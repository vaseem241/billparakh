// Consent-gated GA4. Never send bill/PHI data: only allowlisted aggregate events, no params.
(function(){
var ID='G-7516XY1G4C', KEY='billparakh_analytics_consent', loaded=false;
var ALLOWED={audit_run:1,sample_bill:1,letter_generate:1,calculator_use:1,lookup_search:1};
window.billparakhTrack=function(){};
function loadGA(){
  if(loaded)return; loaded=true;
  var s=document.createElement('script'); s.async=true;
  s.src='https://www.googletagmanager.com/gtag/js?id='+ID;
  document.head.appendChild(s);
  window.dataLayer=window.dataLayer||[];
  function gtag(){window.dataLayer.push(arguments);}
  window.gtag=gtag;
  gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'granted'});
  gtag('js',new Date());
  gtag('config',ID,{anonymize_ip:true,allow_google_signals:false,allow_ad_personalization_signals:false});
  window.billparakhTrack=function(e){ if(ALLOWED[e]) gtag('event',e,{}); };
}
function banner(){
  if(document.getElementById('billparakh-consent'))return;
  var d=document.createElement('div'); d.id='billparakh-consent';
  d.setAttribute('role','region'); d.setAttribute('aria-label','Analytics consent');
  d.style.cssText='position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;background:#0b2b33;color:#fff;padding:14px;border-radius:12px;font:14px system-ui;box-shadow:0 4px 20px rgba(0,0,0,.3)';
  var p=document.createElement('p'); p.style.margin='0 0 10px';
  p.textContent='Optional anonymous analytics help improve BillParakh. Your bill is never uploaded or tracked. Allow analytics?';
  var yes=document.createElement('button'); yes.textContent='Accept';
  var no=document.createElement('button'); no.textContent='Reject';
  yes.style.cssText=no.style.cssText='padding:8px 18px;margin-right:10px;border-radius:8px;border:1px solid #fff;background:transparent;color:#fff;cursor:pointer';
  yes.onclick=function(){try{localStorage.setItem(KEY,'yes');}catch(e){} d.remove(); loadGA();};
  no.onclick=function(){try{localStorage.setItem(KEY,'no');}catch(e){} d.remove();};
  d.appendChild(p); d.appendChild(yes); d.appendChild(no);
  document.body.appendChild(d);
}
var choice=null; try{choice=localStorage.getItem(KEY);}catch(e){}
if(choice==='yes')loadGA();
else if(choice!=='no'){ if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',banner); else banner(); }
})();
