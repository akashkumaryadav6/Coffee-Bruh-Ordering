export const SESSION_CODE_PATTERN=/^(?:[A-HJ-NP-Z2-9]{6}|[A-Z]{3,12}-[A-Z]{3,12})$/;

export function normalizeSessionCode(value:string){
  return value.trim().toUpperCase().replace(/[\s_]+/g,'-').replace(/-+/g,'-');
}
