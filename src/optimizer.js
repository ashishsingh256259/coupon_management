import { status, totalDiscount, transition } from './engine.js';

// 0/1 knapsack with discount as both value and weight. Capacity <= 100.
export function offerEligibility(state, code) {
 const c=Object.hasOwn(state.coupons,code)?state.coupons[code]:null;
 if(!c)return {eligible:false,reason:'Not found'};
 if(state.stack.some(x=>x.code===code))return {eligible:false,reason:'Already applied'};
 if(status(c)!=='Active')return {eligible:false,reason:status(c)};
 if(state.order<c.minOrder)return {eligible:false,reason:'Minimum order not met'};
 if(totalDiscount(state)+c.discount>100)return {eligible:false,reason:'Exceeds discount cap'};
 return {eligible:true,reason:'Eligible'};
}
export function bestCombination(state) {
 const current=totalDiscount(state), capacity=100-current;
 const candidates=Object.entries(state.coupons).filter(([code])=>offerEligibility(state,code).eligible).sort(([a],[b])=>a.localeCompare(b));
 const dp=Array(capacity+1).fill(null);dp[0]=[];
 for(const [code,c] of candidates){
  for(let d=capacity;d>=c.discount;d--){
   const prev=dp[d-c.discount];if(prev===null)continue;
   const next=[...prev,code];
   if(dp[d]===null||next.length<dp[d].length)dp[d]=next;
  }
 }
 let added=capacity;while(added>0&&dp[added]===null)added--;
 const discount=current+added, savedCents=Math.round(state.order*discount);
 return {codes:dp[added],added,discount,eligibleCount:candidates.length,savings:savedCents/100,payable:Math.max(0,(Math.round(state.order*100)-savedCents)/100)};
}
export function applyCombination(state,codes){
 if(!Array.isArray(codes)||!codes.length||codes.length>100)return {ok:false,state,message:'No eligible coupons to apply.'};
 let next=state;
 for(const code of codes){const r=transition(next,{type:'apply',code});if(!r.ok)return {ok:false,state,message:r.message};next=r.state;}
 return {ok:true,state:next,message:codes.length+' recommended coupon(s) applied.'};
}
