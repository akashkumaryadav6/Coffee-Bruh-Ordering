import {NextRequest,NextResponse} from 'next/server';
import {Readable} from 'node:stream';
import ExcelJS from 'exceljs';
import JSZip from 'jszip';
import {z} from 'zod';
import {all,key,needRedis,uid,type MenuItem} from '@/lib/data';
import {error,requireAdmin} from '@/lib/api';

export const runtime='nodejs';
export const maxDuration=30;

const mapSchema=z.object({
  item:z.number().int().nonnegative(),
  type:z.number().int().nonnegative(),
  size:z.number().int().nonnegative().nullable(),
  price:z.number().int().nonnegative()
});

async function normalizeWorkbook(buffer:Buffer):Promise<Buffer>{
  const zip=await JSZip.loadAsync(buffer);
  const names=Object.keys(zip.files);

  for(const name of names){
    if(!name.toLowerCase().endsWith('.xml'))continue;
    const file=zip.file(name);
    if(!file)continue;
    let xml=await file.async('string');
    xml=xml.replace(/<(\/?)[\w.-]+:/g,'<$1');

    if(/^xl\/worksheets\/[^/]+\.xml$/i.test(name)){
      xml=xml.replace(/<tableParts\b[\s\S]*?<\/tableParts>/g,'');
    }else if(/^xl\/worksheets\/_rels\/.+\.xml\.rels$/i.test(name)){
      xml=xml.replace(/<Relationship\b(?=[^>]*\bType="[^"]*\/table")[^>]*\/>/g,'');
    }else if(name.toLowerCase()==='[content_types].xml'){
      xml=xml.replace(/<Override\b(?=[^>]*\bPartName="\/xl\/tables\/)[^>]*\/>/g,'');
    }

    zip.file(name,xml);
  }

  for(const name of names){
    if(/^xl\/tables\/.*\.xml$/i.test(name))zip.remove(name);
  }

  return zip.generateAsync({type:'nodebuffer'});
}

function cellText(value:ExcelJS.CellValue):string{
  if(value===null||value===undefined)return '';
  if(typeof value==='object'){
    if('text' in value&&typeof value.text==='string')return value.text.trim();
    if('richText' in value)return value.richText.map(part=>part.text).join('').trim();
    if('result' in value)return cellText(value.result);
  }
  return String(value).trim();
}

export async function POST(req:NextRequest){
  const auth=await requireAdmin();
  if(auth)return auth;

  try{
    const form=await req.formData();
    const file=form.get('file');
    const action=z.enum(['preview','commit']).parse(String(form.get('action')||'preview'));
    if(!(file instanceof File))return error('Choose an .xlsx file.');
    if(!file.name.toLowerCase().endsWith('.xlsx'))return error('Use an .xlsx file.');

    const workbook=new ExcelJS.Workbook();
    const buffer=Buffer.from(await file.arrayBuffer());
    const normalizedBuffer=await normalizeWorkbook(buffer);
    await workbook.xlsx.read(Readable.from([normalizedBuffer]));
    const sheet=workbook.worksheets[0];
    if(!sheet)return error('The workbook has no sheets.');

    const scanRows=Math.min(sheet.rowCount,50);
    let headerRow=0;
    let headers:string[]=[];
    let automaticMap:{item:number|null,type:number|null,size:number|null,price:number|null}|null=null;

    for(let rowNumber=1;rowNumber<=scanRows;rowNumber++){
      const values:string[]=[];
      sheet.getRow(rowNumber).eachCell((cell,index)=>values[index-1]=cellText(cell.value));
      const normalized=values.map(value=>value.toLowerCase().replace(/[^a-z]/g,''));
      const find=(...names:string[])=>normalized.findIndex(value=>names.includes(value));
      const item=find('item','itemname','name');
      const type=find('type','category');
      const price=find('price');

      if(item!==-1&&type!==-1&&price!==-1){
        headerRow=rowNumber;
        headers=values;
        automaticMap={item,type,size:find('size')<0?null:find('size'),price};
        break;
      }
    }

    if(!headerRow)return error('Could not find a header row containing Item, Type and Price.');

    let map:{item:number,type:number,size:number|null,price:number};
    try{
      map=mapSchema.parse(JSON.parse(String(form.get('mapping')||'')));
    }catch{
      if(!automaticMap)return error('Map the Item, Type and Price columns to continue.');
      if(automaticMap.item===null||automaticMap.type===null||automaticMap.price===null){
        return NextResponse.json({error:'Map Item, Type and Price columns to continue.',headers},{status:400});
      }
      map={item:automaticMap.item,type:automaticMap.type,size:automaticMap.size,price:automaticMap.price};
    }

    const rows:any[]=[];
    const seen=new Set<string>();
    const existingMenu=await all<MenuItem>(key.menu);

    for(let number=headerRow+1;number<=sheet.rowCount;number++){
      const row=sheet.getRow(number);
      const raw=(index:number|null)=>index===null?null:row.getCell(index+1).value;
      const item=cellText(raw(map.item));
      const typeText=cellText(raw(map.type));
      const type=typeText.toLowerCase().startsWith('d')?'Drink':typeText.toLowerCase().startsWith('f')?'Food':null;
      const sizeText=cellText(raw(map.size));
      const sizeCandidate=type==='Drink'?sizeText:null;
      const size=sizeCandidate&&!['—','–','-','n/a','na','not applicable'].includes(sizeCandidate.toLowerCase())?sizeCandidate:null;
      const priceRaw=raw(map.price);
      const priceText=cellText(priceRaw);
      const price=priceText===''?null:Number(priceText);
      const issues:string[]=[];

      if(!item&&!typeText&&priceRaw===null)continue;
      if(!item)issues.push('Missing item name');
      if(!type)issues.push('Type must be Food or Drink');
      if(price!==null&&(!Number.isFinite(price)||price<0))issues.push('Price must be zero or greater');

      const keyText=`${type}|${item.toLowerCase()}|${size||''}`;
      if(item&&type&&seen.has(keyText))issues.push('Duplicate row in file');
      if(item&&type)seen.add(keyText);

      const exists=!!existingMenu.find(menuItem=>menuItem.category===type&&menuItem.name.toLowerCase()===item.toLowerCase()&&menuItem.size===size);
      rows.push({row:number,item,type,size,price,issues,exists,status:issues.length?'Invalid':exists?'Duplicate':price===null?'Unpriced':'Ready'});
    }

    if(action==='preview')return NextResponse.json({headers,rows});

    const strategy=z.enum(['replace','update']).parse(String(form.get('strategy')||'update'));
    const invalid=rows.filter(row=>row.issues.length);
    if(invalid.length)return error(`Fix ${invalid.length} invalid row(s) before importing.`);

    const redis=needRedis();
    let current=await all<MenuItem>(key.menu);
    if(strategy==='replace'){
      for(const menuItem of current){
        await redis.srem(key.menu,menuItem.id);
        await redis.del(menuItem.id);
      }
      await redis.del(key.sampleMenu);
      current=[];
    }

    let imported=0;
    for(const row of rows){
      const existing=current.find(menuItem=>menuItem.category===row.type&&menuItem.name.toLowerCase()===row.item.toLowerCase()&&menuItem.size===row.size);
      if(existing){
        if(strategy==='update'){
          await redis.set(existing.id,{...existing,price:row.price,isAvailable:true});
          imported++;
        }
        continue;
      }

      const menuItem:MenuItem={id:uid(),category:row.type,name:row.item,size:row.size,price:row.price,isAvailable:true};
      await redis.set(menuItem.id,menuItem);
      await redis.sadd(key.menu,menuItem.id);
      imported++;
    }

    return NextResponse.json({ok:true,imported,strategy});
  }catch(e){
    return error(e instanceof Error?e.message:'Import failed.',400);
  }
}
