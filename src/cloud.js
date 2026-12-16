const url=(import.meta.env.VITE_COUPONDS_URL||'').replace(/\/$/,'');
const key=import.meta.env.VITE_COUPONDS_PUBLISHABLE_KEY||'';
export const configured=Boolean(url&&key&&(/^sb_publishable_/.test(key)));
async function request(path,{token,method='GET',body,prefer}={}){
 if(!configured)throw new Error('Cloud portal is not configured. The local DSA lab is available.');
 const c=new AbortController(),timer=setTimeout(()=>c.abort(),15000);
 try{
  const r=await fetch(url+path,{method,signal:c.signal,headers:{apikey:key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...(prefer?{Prefer:prefer}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
  const data=r.status===204?null:await r.json();
  if(!r.ok){const error=new Error(data?.message||data?.msg||data?.error_description||'Request failed ('+r.status+')');error.status=r.status;throw error;}
  return data;
 }catch(e){if(c.signal.aborted)throw new Error('Connection timed out. Please retry.');throw e;}finally{clearTimeout(timer);}
}
export const cloud={
 signup:(email,password)=>request('/auth/v1/signup',{method:'POST',body:{email,password}}),
 login:(email,password)=>request('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}}),
 logout:token=>request('/auth/v1/logout?scope=local',{method:'POST',token}),
 role:async token=>(await request('/rest/v1/couponds_admins?select=user_id&limit=1',{token})).length?'admin':'customer',
 offers:token=>request('/rest/v1/couponds_offers?select=*&order=created_at.desc&limit=200',{token}),
 history:token=>request('/rest/v1/couponds_redemptions?select=*&order=created_at.desc&limit=100',{token}),
 create:(token,body)=>request('/rest/v1/couponds_offers',{method:'POST',token,body,prefer:'return=representation'}),
 update:(token,code,body)=>request('/rest/v1/couponds_offers?code=eq.'+encodeURIComponent(code),{method:'PATCH',token,body,prefer:'return=representation'}),
 redeem:(token,code,amount)=>request('/rest/v1/rpc/couponds_redeem',{method:'POST',token,body:{p_code:code,p_order_cents:amount}})
};
