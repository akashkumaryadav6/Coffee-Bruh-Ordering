import { NextResponse } from 'next/server';
import { cookies, headers } from 'next/headers';
import { validCookie } from './data';
import { consumeIpLimit } from './rate-limit';
export const error=(message:string,status=400)=>NextResponse.json({error:message},{status});
export async function admin(){const c=await cookies();return validCookie(c.get('cd_admin')?.value);}
export async function requireAdmin(){if(!await admin())return error('Admin login required.',401);return null;}
export async function ipLimit(){const h=await headers();const ip=h.get('x-forwarded-for')?.split(',')[0]?.trim()||'unknown';return consumeIpLimit('login',ip);}
