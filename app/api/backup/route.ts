import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { all, key, needRedis, ADMIN_ORDER_PERSON_ID, type Person, type MenuItem, type Session, type Order } from '@/lib/data';
import { error, requireAdmin } from '@/lib/api';

export const runtime = 'nodejs';
const backupSchema = z.object({
  version: z.literal(1), createdAt: z.string(), people: z.array(z.unknown()), menu: z.array(z.unknown()),
  sessions: z.array(z.unknown()), orders: z.array(z.object({sessionId:z.string(),personId:z.string(),order:z.unknown()})),
});

export async function GET() {
  const auth = await requireAdmin(); if (auth) return auth;
  try {
    const r=needRedis(), people=await all<Person>(key.people), menu=await all<MenuItem>(key.menu), sessions=await all<Session>(key.sessions);
    const orders:{sessionId:string;personId:string;order:Order}[]=[];
    for (const s of sessions) for (const rawId of await r.smembers(key.orders(s.id))) {
      const personId=String(rawId), order=await r.get<Order>(key.order(s.id,personId));
      if(order)orders.push({sessionId:s.id,personId,order});
    }
    const date=new Date().toISOString().slice(0,10);
    const samplePeople=await r.smembers(key.samplePeople),sampleMenu=await r.smembers(key.sampleMenu);
    return NextResponse.json({version:1,createdAt:new Date().toISOString(),people,menu,sessions,orders,samplePeople,sampleMenu}, {
      headers:{'Content-Disposition':`attachment; filename="Coffee_Dude_Backup_${date}.json"`},
    });
  } catch(e) { return error(e instanceof Error?e.message:'Backup failed.',500); }
}

export async function POST(req:NextRequest) {
  const auth=await requireAdmin(); if(auth)return auth;
  try {
    const body=backupSchema.extend({samplePeople:z.array(z.string()).default([]),sampleMenu:z.array(z.string()).default([])}).parse(await req.json()), r=needRedis();
    const people=body.people.map(x=>z.object({id:z.string(),name:z.string().min(1),isActive:z.boolean(),createdAt:z.string()}).parse(x));
    const menu=body.menu.map(x=>z.object({id:z.string(),category:z.enum(['Food','Drink']),name:z.string(),size:z.string().nullable(),price:z.number().nonnegative().nullable(),isAvailable:z.boolean()}).parse(x));
    const sessions=body.sessions.map(x=>z.object({id:z.string(),date:z.string(),code:z.string().regex(/^(?:[A-HJ-NP-Z2-9]{6}|[A-Z]{3,12}-[A-Z]{3,12})$/),status:z.enum(['open','locked']),peopleCount:z.number().optional(),createdAt:z.string(),updatedAt:z.string()}).parse(x));
    const orderSchema=z.object({personId:z.string(),personNameSnapshot:z.string(),createdAt:z.string(),updatedAt:z.string(),drink:z.object({name:z.string(),size:z.string().nullable().optional(),qty:z.number().int().min(1).safe(),unitPriceSnapshot:z.number().nonnegative().nullable()}).nullable(),food:z.object({name:z.string(),qty:z.number().int().min(1).safe(),unitPriceSnapshot:z.number().nonnegative().nullable()}).nullable(),adminItems:z.array(z.object({id:z.string(),category:z.enum(['Food','Drink']),name:z.string(),size:z.string().nullable().optional(),qty:z.number().int().min(1).safe(),unitPriceSnapshot:z.number().nonnegative().nullable(),delivered:z.boolean()})).optional(),drinkDelivered:z.boolean(),foodDelivered:z.boolean(),totalAmount:z.number().nonnegative().nullable()}).refine(o=>o.drink||o.food||o.adminItems?.length,'An order must contain food, a drink, or Admin order items.');
    const orders=body.orders.map(x=>({sessionId:x.sessionId,personId:x.personId,order:orderSchema.parse(x.order)}));
    const ids=new Set(people.map(p=>p.id)),sessionIds=new Set(sessions.map(s=>s.id));
    if(ids.size!==people.length||sessionIds.size!==sessions.length)throw new Error('Backup contains duplicate people or sessions.');
    if(new Set(sessions.map(s=>s.date)).size!==sessions.length||new Set(sessions.map(s=>s.code)).size!==sessions.length)throw new Error('Backup contains duplicate dates or session codes.');
    const orderKeys=new Set<string>();for(const x of orders){const k=`${x.sessionId}:${x.personId}`,isAdminOrder=x.personId===ADMIN_ORDER_PERSON_ID;if(!sessionIds.has(x.sessionId)||(!ids.has(x.personId)&&!isAdminOrder)||x.order.personId!==x.personId||orderKeys.has(k)||(isAdminOrder&&!x.order.adminItems?.length)||(!isAdminOrder&&x.order.adminItems?.length))throw new Error('Backup contains an order with an invalid or repeated reference.');orderKeys.add(k)}
    for(const s of await all<Session>(key.sessions)){
      for(const id of await r.smembers(key.orders(s.id)))await r.del(key.order(s.id,String(id)));
      await r.del(key.orders(s.id),key.session(s.id),key.date(s.date),key.code(s.code));
    }
    for(const p of await all<Person>(key.people))await r.del(p.id);
    for(const m of await all<MenuItem>(key.menu))await r.del(m.id);
    await r.del(key.people,key.menu,key.sessions,key.sampleMenu,key.samplePeople);
    for(const p of people){await r.set(p.id,p);await r.sadd(key.people,p.id);}
    for(const m of menu){await r.set(m.id,m);await r.sadd(key.menu,m.id);}
    for(const s of sessions){await r.set(key.session(s.id),s);await r.set(key.date(s.date),s.id);await r.set(key.code(s.code),s.id);await r.sadd(key.sessions,s.id);}
    for(const item of orders){await r.set(key.order(item.sessionId,item.personId),item.order);await r.sadd(key.orders(item.sessionId),item.personId);}
    for(const id of body.samplePeople)if(ids.has(id))await r.sadd(key.samplePeople,id);
    for(const id of body.sampleMenu)if(menu.some(m=>m.id===id))await r.sadd(key.sampleMenu,id);
    return NextResponse.json({ok:true,message:'Backup restored.'});
  } catch(e) { return error(e instanceof Error?e.message:'Backup is invalid.',400); }
}
