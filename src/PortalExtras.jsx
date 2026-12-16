import React,{useState} from 'react';
import {campaignStatus,summarizeActivity,receiptCsv} from './portalInsights.js';
const money=c=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(Number(c)/100);
export function OfferFilters({filter,setFilter,sort,setSort,admin=false}){
 return <div className="portal-filterbar"><label>Show<select value={filter} onChange={e=>setFilter(e.target.value)}>{(admin?['All','Active','Inactive','Expired','Sold out']:['All','Eligible','Saved','Redeemed','Sold out']).map(x=><option key={x}>{x}</option>)}</select></label><label>Sort by<select value={sort} onChange={e=>setSort(e.target.value)}><option value="discount">Highest discount</option><option value="minimum">Lowest minimum</option><option value="expiry">Ending soon</option><option value="code">Code A–Z</option>{admin&&<option value="usage">Most redeemed</option>}</select></label></div>
}
export function CouponTools({code,saved,toggle}){
 const [message,setMessage]=useState('');
 return <div className="coupon-tools"><button type="button" className="button subtle compact" aria-pressed={saved} aria-label={(saved?'Remove saved coupon ':'Save coupon ')+code} onClick={toggle}>{saved?'♥ Saved':'♡ Save'}</button><button type="button" className="button subtle compact" onClick={async()=>{try{await navigator.clipboard.writeText(code);setMessage('Copied!')}catch{setMessage('Select and copy the code above.')}}}>Copy code</button>{message&&<small role="status">{message}</small>}</div>
}
export function Insights({offers,history}){
 const m=summarizeActivity(history),max=m.top[0]?.count||1;
 return <section className="panel insight-grid"><div><h2>Campaign health</h2><p className="hint">Based on the loaded catalog.</p><div className="health-rows">{['Active','Inactive','Expired','Sold out'].map(s=><div key={s}><span>{s}</span><b>{offers.filter(c=>campaignStatus(c)===s).length}</b></div>)}</div></div><div><h2>Popular campaigns</h2><p className="hint">Based on the most recent {history.length} redemptions.</p>{m.top.length?m.top.slice(0,5).map(x=><div className="ranking" key={x.code}><div><b className="mono">{x.code}</b><small>{x.count} redeemed · {money(x.savings)} saved</small></div><div className="rank-track"><span style={{width:(100*x.count/max)+'%'}}/></div></div>):<p className="empty">Campaign insights appear after customer redemptions.</p>}<div className="insight-foot">Average saving per recent receipt <strong>{money(m.average)}</strong></div></div></section>
}
export function ExportReceipts({rows,admin}){return <button className="button secondary" disabled={!rows.length} onClick={()=>{const url=URL.createObjectURL(new Blob([receiptCsv(rows,{admin})],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=admin?'couponds-campaign-activity.csv':'couponds-my-receipts.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}}>Export CSV</button>}
