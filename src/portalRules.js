export const toCents=v=>Math.round(Number(v)*100);
export const validAmount=v=>typeof v==='string'&&v.trim()!==''&&Number.isFinite(Number(v))&&Number(v)>0&&Number(v)<=1e7&&Math.abs(Number(v)*100-toCents(v))<0.00001;
export const activeOffer=(c,now=Date.now())=>c.active===true&&(!c.expires_at||Date.parse(c.expires_at)>now);
export const eligibleOffer=(c,amount,used,now=Date.now())=>activeOffer(c,now)&&validAmount(amount)&&!used.has(c.code)&&c.used_count<c.usage_limit&&toCents(amount)>=c.min_order_cents;
export const adminAllowed=role=>role==='admin';
