import {activeOffer,eligibleOffer} from './portalRules.js';
export function campaignStatus(c,now=Date.now()){
 if(!c.active)return 'Inactive';
 if(!activeOffer(c,now))return 'Expired';
 if(c.used_count>=c.usage_limit)return 'Sold out';
 return 'Active';
}
export function selectOffers(offers,{query='',filter='All',sort='discount',amount='1500',used=new Set(),saved=new Set(),admin=false,now=Date.now()}={}){
 return offers.filter(c=>{
 if(!admin&&!activeOffer(c,now))return false;
 if(!(c.code+' '+c.title).toLowerCase().includes(query.trim().toLowerCase()))return false;
 if(filter==='All')return true;
 if(filter==='Saved')return saved.has(c.code);
 if(filter==='Eligible')return eligibleOffer(c,amount,used,now);
 if(filter==='Redeemed')return used.has(c.code);
 return campaignStatus(c,now)===filter;
 }).sort((a,b)=>sort==='discount'?b.discount-a.discount||a.code.localeCompare(b.code):sort==='minimum'?a.min_order_cents-b.min_order_cents||a.code.localeCompare(b.code):sort==='usage'?b.used_count-a.used_count||a.code.localeCompare(b.code):sort==='expiry'?(a.expires_at?Date.parse(a.expires_at):Infinity)-(b.expires_at?Date.parse(b.expires_at):Infinity)||a.code.localeCompare(b.code):a.code.localeCompare(b.code));
}
export function summarizeActivity(rows){
 const byCode=new Map();
 let savings=0,orders=0;
 for(const row of rows){
  savings+=Number(row.savings_cents);orders+=Number(row.order_cents);
  const x=byCode.get(row.code)||{code:row.code,count:0,savings:0};
  x.count++;x.savings+=Number(row.savings_cents);byCode.set(row.code,x);
 }
 return {savings,orders,count:rows.length,average:rows.length?Math.round(savings/rows.length):0,top:[...byCode.values()].sort((a,b)=>b.count-a.count||b.savings-a.savings||a.code.localeCompare(b.code))};
}
export function receiptCsv(rows,{admin=false}={}){
 const cell=value=>{let s=String(value??'');if(/^[\s]*[=+\-@]/.test(s)||/^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
 return [['Coupon',...(admin?['Customer ID']:[]),'Order INR','Savings INR','Timestamp'],...rows.map(r=>[r.code,...(admin?[r.user_id]:[]),(Number(r.order_cents)/100).toFixed(2),(Number(r.savings_cents)/100).toFixed(2),r.created_at])].map(row=>row.map(cell).join(',')).join('\r\n');
}
export function loadSaved(storage,uid){
 try{const data=JSON.parse(storage.getItem('couponds-saved:'+uid)||'[]');return new Set(Array.isArray(data)?data.filter(c=>typeof c==='string'&&/^[A-Z0-9_-]{3,32}$/.test(c)).slice(0,500):[])}catch{return new Set()}
}
