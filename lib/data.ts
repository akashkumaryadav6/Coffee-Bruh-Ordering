import { createHmac, timingSafeEqual, randomBytes } from 'node:crypto';
import { needRedis } from './redis';
export { needRedis } from './redis';
export type Person={id:string,name:string,isActive:boolean,createdAt:string};
export type MenuItem={id:string,category:'Food'|'Drink',name:string,size:string|null,price:number|null,isAvailable:boolean};
export type Choice={name:string,size?:string|null,qty:number,unitPriceSnapshot:number|null};
export type AdminOrderItem=Choice&{id:string,category:'Food'|'Drink',delivered:boolean};
export type Order={personId:string,personNameSnapshot:string,createdAt:string,updatedAt:string,drink:Choice|null,food:Choice|null,adminItems?:AdminOrderItem[],drinkDelivered:boolean,foodDelivered:boolean,totalAmount:number|null};
export const ADMIN_ORDER_PERSON_ID='__admin__';
export type Session={id:string,date:string,code:string,status:'open'|'locked',peopleCount?:number,createdAt:string,updatedAt:string};
export const uid=()=>randomBytes(9).toString('hex');
export const key={people:'people',menu:'menu',sessions:'sessions',samplePeople:'samples:people',sampleMenu:'samples:menu',orders:(s:string)=>`orders:${s}`,session:(s:string)=>`session:${s}`,order:(s:string,p:string)=>`order:${s}:${p}`,date:(d:string)=>`date:${d}`,code:(c:string)=>`code:${c}`,attempt:(ip:string)=>`attempt:${ip}`};
export async function all<T>(k:string){const r=needRedis();const ids=await r.smembers(k);if(!ids.length)return [] as T[];const vals=await r.mget<(T|null)[]>(...ids.map(String));return vals.filter((v):v is T=>!!v);}
export function sign(value:string){return createHmac('sha256',process.env.SESSION_SECRET||'').update(value).digest('base64url');}
export function validCookie(value:string|undefined){if(!value||!process.env.SESSION_SECRET)return false;const [payload,sig]=value.split('.');if(!payload||!sig)return false;const expected=sign(payload);try{return timingSafeEqual(Buffer.from(sig),Buffer.from(expected))&&payload==='admin';}catch{return false;}}
export function cookieValue(){return `admin.${sign('admin')}`;}
export const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata'}).format(new Date());
