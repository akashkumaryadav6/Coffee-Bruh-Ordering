import {NextRequest,NextResponse} from 'next/server';
import ExcelJS from 'exceljs';
import {z} from 'zod';
import {all,key,needRedis,ADMIN_ORDER_PERSON_ID,type Session,type Person,type Order} from '@/lib/data';
import {requireAdmin,error} from '@/lib/api';

export const runtime='nodejs';

export async function GET(req:NextRequest){
 const auth=await requireAdmin();if(auth)return auth;
 try{
  const parsed=z.string().min(1).max(80).safeParse(req.nextUrl.searchParams.get('session'));
  if(!parsed.success)return error('Session is required.');
  const id=parsed.data,r=needRedis(),s=await r.get<Session>(key.session(id));
  if(!s)return error('Session not found.',404);
  const people=await all<Person>(key.people),orders:Order[]=[];
  for(const p of people){const o=await r.get<Order>(key.order(id,p.id));if(o)orders.push(o)}
  const adminOrder=await r.get<Order>(key.order(id,ADMIN_ORDER_PERSON_ID));
  if(adminOrder)orders.push(adminOrder);
  const wb=new ExcelJS.Workbook(),sheet=wb.addWorksheet('Orders');
  sheet.columns=[{header:'Name',key:'name',width:26},{header:'Food',key:'food',width:34},{header:'Drink (Size)',key:'drink',width:34},{header:'Total',key:'total',width:16}];
  let grand=0,hasUnpriced=false;
  for(const p of people){
   const o=orders.find(x=>x.personId===p.id),f=o?.food,d=o?.drink,total=o?.totalAmount??null;
   if(o?.totalAmount===null)hasUnpriced=true;
   if(o?.drink?.unitPriceSnapshot!=null)grand+=o.drink.qty*o.drink.unitPriceSnapshot;
   if(o?.food?.unitPriceSnapshot!=null)grand+=o.food.qty*o.food.unitPriceSnapshot;
   sheet.addRow({name:p.name,food:f?`${f.name} × ${f.qty}`:'',drink:d?`${d.name} (${d.size||'Regular'}) × ${d.qty}`:'',total:total===null?'Unpriced':total});
  }
  if(adminOrder){
   const adminFood=adminOrder.adminItems?.filter(item=>item.category==='Food')||[];
   const adminDrinks=adminOrder.adminItems?.filter(item=>item.category==='Drink')||[];
   if(adminOrder.totalAmount===null)hasUnpriced=true;
   for(const item of adminOrder.adminItems||[])if(item.unitPriceSnapshot!==null)grand+=item.qty*item.unitPriceSnapshot;
   sheet.addRow({name:'Admin',food:adminFood.map(item=>`${item.name} × ${item.qty}`).join(', '),drink:adminDrinks.map(item=>`${item.name}${item.size?` (${item.size})`:''} × ${item.qty}`).join(', '),total:adminOrder.totalAmount===null?'Unpriced':adminOrder.totalAmount});
  }
  sheet.addRow({name:'Grand Total',total:hasUnpriced?'Unpriced':grand});
  sheet.getColumn(4).numFmt='₹#,##0.00';
  sheet.getRow(1).font={bold:true,color:{argb:'FFFFFFFF'}};
  sheet.getRow(1).fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF563829'}};
  const detail=wb.addWorksheet('Item detail');
  detail.columns=[{header:'Category',key:'category',width:16},{header:'Item',key:'item',width:28},{header:'Size',key:'size',width:16},{header:'Person',key:'person',width:26},{header:'Quantity',key:'qty',width:14},{header:'Unit price',key:'price',width:16},{header:'Line total',key:'total',width:16}];
  for(const o of orders){
   if(o.drink)detail.addRow({category:'Drink',item:o.drink.name,size:o.drink.size,person:o.personNameSnapshot,qty:o.drink.qty,price:o.drink.unitPriceSnapshot??'Unpriced',total:o.drink.unitPriceSnapshot===null?'Unpriced':o.drink.qty*o.drink.unitPriceSnapshot});
   if(o.food)detail.addRow({category:'Food',item:o.food.name,person:o.personNameSnapshot,qty:o.food.qty,price:o.food.unitPriceSnapshot??'Unpriced',total:o.food.unitPriceSnapshot===null?'Unpriced':o.food.qty*o.food.unitPriceSnapshot});
   for(const item of o.adminItems||[])detail.addRow({category:item.category,item:item.name,size:item.size,person:o.personNameSnapshot,qty:item.qty,price:item.unitPriceSnapshot??'Unpriced',total:item.unitPriceSnapshot===null?'Unpriced':item.qty*item.unitPriceSnapshot});
  }
  detail.getRow(1).font={bold:true};
  const buf=await wb.xlsx.writeBuffer();
  return new NextResponse(buf,{headers:{'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Content-Disposition':`attachment; filename="Coffee_Dude_Orders_${s.date}.xlsx"`}});
 }catch(e){return error(e instanceof Error?e.message:'Export failed.',500)}
}
