import {NextRequest,NextResponse} from 'next/server';import {z} from 'zod';import {all,key,needRedis,uid,ADMIN_ORDER_PERSON_ID,type Session,type Person,type MenuItem,type Order,type AdminOrderItem} from '@/lib/data';import {normalizeSessionCode,SESSION_CODE_PATTERN} from '@/lib/session-code';import {admin,error,requireAdmin} from '@/lib/api';
const quantity=z.number().int().positive().safe();
const payload=z.object({sessionId:z.string(),personId:z.string(),code:z.string().regex(SESSION_CODE_PATTERN).optional(),drink:z.object({name:z.string(),size:z.string().nullable(),qty:quantity}).nullable().optional(),food:z.object({name:z.string(),qty:quantity}).nullable().optional(),items:z.array(z.object({id:z.string().optional(),category:z.enum(['Food','Drink']),name:z.string(),size:z.string().nullable(),qty:quantity})).optional()}).superRefine((v,ctx)=>{if(v.personId===ADMIN_ORDER_PERSON_ID){if(!v.items?.length||v.drink||v.food)ctx.addIssue({code:'custom',message:'Add at least one Admin order item.'})}else if(v.items?.length||(!v.drink&&!v.food))ctx.addIssue({code:'custom',message:'Choose at least a drink or food.'})});
export async function GET(req:NextRequest){try{const params=Object.fromEntries(req.nextUrl.searchParams);params.code=normalizeSessionCode(params.code||'');const q=z.object({sessionId:z.string().min(1).max(80),personId:z.string().min(1).max(80),code:z.string().regex(SESSION_CODE_PATTERN)}).safeParse(params);if(!q.success)return error('Invalid order lookup.');const {sessionId,personId,code}=q.data;if(personId===ADMIN_ORDER_PERSON_ID&&!await admin())return error('Admin login required.',403);const r=needRedis(),[mappedSessionId,o]=await Promise.all([r.get<string>(key.code(code)),r.get<Order>(key.order(sessionId,personId))]);if(mappedSessionId!==sessionId)return error('Invalid session code.',403);return NextResponse.json({order:o||null})}catch{return error('Could not load your order.',500)}}
export async function POST(req:NextRequest){
 try{
  const v=payload.parse(await req.json()),r=needRedis(),isAdmin=await admin(),isAdminOrder=v.personId===ADMIN_ORDER_PERSON_ID;
  if(isAdminOrder&&!isAdmin)return error('Admin login required.',403);
  if(!isAdmin&&!v.code)return error('Invalid session code.',403);
  if(!isAdminOrder&&[v.drink?.qty,v.food?.qty].some(q=>q!==undefined&&q!==1))return error('Only admins may order multiple quantities.',403);
  const [mappedSessionId,s]=await Promise.all([isAdmin?Promise.resolve(v.sessionId):r.get<string>(key.code(v.code!.toUpperCase())),r.get<Session>(key.session(v.sessionId))]);
  if(!isAdmin&&mappedSessionId!==v.sessionId)return error('Invalid session code.',403);
  if(!s)return error('Session not found.',404);
  if(s.status!=='open'&&!isAdmin)return error('Ordering is closed.',423);
  const [menuItems,old,person]=await Promise.all([all<MenuItem>(key.menu),r.get<Order>(key.order(s.id,v.personId)),isAdminOrder?Promise.resolve(null):r.get<Person>(v.personId)]),menu=menuItems.filter(x=>x.isAvailable);
  let o:Order;
  if(isAdminOrder){
   const items:AdminOrderItem[]=[];
   for(const item of v.items||[]){
    const size=item.category==='Drink'?item.size:null,m=menu.find(x=>x.category===item.category&&x.name===item.name&&x.size===size);
    if(!m)return error(`That ${item.category.toLowerCase()} item${size?` or size`:''} is unavailable.`);
    const previous=old?.adminItems?.find(x=>x.id===item.id&&x.category===item.category&&x.name===item.name&&x.size===size&&x.qty===item.qty);
    items.push({id:previous?.id||uid(),category:item.category,name:m.name,size:m.size,qty:item.qty,unitPriceSnapshot:m.price,delivered:previous?.delivered||false});
   }
   const total=items.reduce((sum,item)=>sum+(item.unitPriceSnapshot===null?0:item.qty*item.unitPriceSnapshot),0);
   o={personId:ADMIN_ORDER_PERSON_ID,personNameSnapshot:'Admin',createdAt:old?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString(),drink:null,food:null,adminItems:items,drinkDelivered:false,foodDelivered:false,totalAmount:items.some(item=>item.unitPriceSnapshot===null)?null:total};
  }else{
   const p=person;if(!p?.isActive)return error('Person not found.',404);
   let drink=null,food=null;
   if(v.drink){const m=menu.find(x=>x.category==='Drink'&&x.name===v.drink!.name&&x.size===v.drink!.size);if(!m)return error('That drink or size is unavailable.');drink={name:m.name,size:m.size,qty:v.drink.qty,unitPriceSnapshot:m.price}}
   if(v.food){const m=menu.find(x=>x.category==='Food'&&x.name===v.food!.name);if(!m)return error('That food is unavailable.');food={name:m.name,qty:v.food.qty,unitPriceSnapshot:m.price}}
   const total=(drink&&drink.unitPriceSnapshot!==null?drink.qty*drink.unitPriceSnapshot:0)+(food&&food.unitPriceSnapshot!==null?food.qty*food.unitPriceSnapshot:0);
   o={personId:p.id,personNameSnapshot:p.name,createdAt:old?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString(),drink,food,drinkDelivered:old?.drinkDelivered||false,foodDelivered:old?.foodDelivered||false,totalAmount:drink?.unitPriceSnapshot===null||food?.unitPriceSnapshot===null?null:total};
  }
  const writes=r.pipeline();writes.set(key.order(s.id,v.personId),o);writes.sadd(key.orders(s.id),v.personId);await writes.exec();
  return NextResponse.json({ok:true,order:o});
 }catch(e){return error(e instanceof Error?e.message:'Invalid order.')}
}
export async function PATCH(req:NextRequest){const auth=await requireAdmin();if(auth)return auth;try{const {sessionId,personId,drinkDelivered,foodDelivered,adminItemId,adminItemDelivered}=z.object({sessionId:z.string(),personId:z.string(),drinkDelivered:z.boolean().optional(),foodDelivered:z.boolean().optional(),adminItemId:z.string().optional(),adminItemDelivered:z.boolean().optional()}).parse(await req.json());const r=needRedis(),o=await r.get<Order>(key.order(sessionId,personId));if(!o)return error('Order not found.',404);if(personId===ADMIN_ORDER_PERSON_ID){const item=o.adminItems?.find(x=>x.id===adminItemId);if(!item||adminItemDelivered===undefined)return error('Admin order item not found.',404);item.delivered=adminItemDelivered}else{if(drinkDelivered!==undefined)o.drinkDelivered=drinkDelivered;if(foodDelivered!==undefined)o.foodDelivered=foodDelivered}await r.set(key.order(sessionId,personId),o);return NextResponse.json(o)}catch{return error('Could not update order.')}}
export async function DELETE(req:NextRequest){try{const body=z.object({sessionId:z.string().min(1).max(80),personId:z.string().min(1).max(80),code:z.string().regex(SESSION_CODE_PATTERN).optional()}).parse(await req.json()),r=needRedis(),isAdmin=await admin();if(body.personId===ADMIN_ORDER_PERSON_ID&&!isAdmin)return error('Admin login required.',403);if(!isAdmin){if(!body.code||await r.get<string>(key.code(body.code.toUpperCase()))!==body.sessionId)return error('Invalid session code.',403);const session=await r.get<Session>(key.session(body.sessionId));if(!session)return error('Session not found.',404);if(session.status!=='open')return error('Ordering is closed.',423)}await r.del(key.order(body.sessionId,body.personId));await r.srem(key.orders(body.sessionId),body.personId);return NextResponse.json({ok:true})}catch{return error('Could not remove order.')}}
