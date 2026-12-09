const API=import.meta.env.VITE_API_URL||'';
const KEY='fieldnotes_analytics_consent';
const VISITOR='fieldnotes_visitor_id';
function id(){return globalThis.crypto?.randomUUID?.()||String(Date.now())+'-'+Math.random().toString(36).slice(2);}
export function getAnalyticsConsent(){return localStorage.getItem(KEY)||'unset';}
export function setAnalyticsConsent(value){localStorage.setItem(KEY,value);}
export function track(event='page_view',page=window.location.pathname){
 if(getAnalyticsConsent()!=='accepted'||!API)return;
 let visitorId=localStorage.getItem(VISITOR);if(!visitorId){visitorId=id();localStorage.setItem(VISITOR,visitorId);}
 const payload={visitorId,event,page,referrer:document.referrer||'',path:window.location.pathname,language:navigator.language||'',screen:screen.width+'x'+screen.height};
 fetch(API+'/api/track',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),keepalive:true}).catch(()=>{});
}