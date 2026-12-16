import React from 'react';
import { bestCombination, offerEligibility } from './optimizer.js';
export default function SmartOffers({state,onApply,money}){
 const plan=bestCombination(state);
 const current=state.stack.reduce((sum,c)=>sum+c.discount,0);
 return <section className="smart-panel" aria-labelledby="smart-title">
  <div className="smart-intro"><div className="smart-kicker"><span className="smart-spark">✦</span> SMART SAVINGS · DYNAMIC PROGRAMMING</div><h2 id="smart-title">Get the best deal.</h2><p>Find the highest valid combined discount for this order, without exceeding 100%.</p><div className="smart-codes">{plan.codes.length?plan.codes.map(c=><span className="mono" key={c}>{c}</span>):<span>{current===100?'Maximum discount reached':'No additional eligible coupons'}</span>}</div><div className="smart-actions"><button type="button" className="button primary" disabled={!plan.codes.length} onClick={()=>onApply(plan.codes)}>Apply best combination →</button><small>{plan.eligibleCount} eligible offers · {plan.codes.length} selected</small></div></div>
  <div className="smart-summary"><div className="smart-result"><span>Best possible discount</span><strong>{plan.discount}<small>%</small></strong></div><div className="saving-meter" role="meter" aria-label="Best possible discount" aria-valuemin={0} aria-valuemax={100} aria-valuenow={plan.discount}><span style={{width:plan.discount+'%'}}/></div><div className="smart-money"><div><small>Estimated savings</small><strong>{money(plan.savings)}</strong></div><div><small>New total</small><strong>{money(plan.payable)}</strong></div></div><small className="smart-foot">Preview only · no payment or real redemption</small></div>
 </section>
}
export function Eligibility({state,code}){const e=offerEligibility(state,code);return <span className={'eligibility '+(e.eligible?'eligible':'ineligible')}>{e.eligible?'✓ ':''}{e.reason}</span>}
export function downloadActivity(log){
 const url=URL.createObjectURL(new Blob([JSON.stringify({format:'CouponDS-activity-v1',exportedAt:new Date().toISOString(),events:log},null,2)],{type:'application/json'}));
 const link=document.createElement('a');link.href=url;link.download='couponds-activity.json';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
