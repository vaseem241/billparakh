// Consent-gated GA4 placeholder. Owner: replace YOUR_GA4_ID. Never send bill/PHI data.
window.sahibillTrack=function(){};let loaded=false;
function loadGA(){if(loaded||'YOUR_GA4_ID'.includes('YOUR'))return;loaded=true;const s=document.createElement('script');s.src='https://www.googletagmanager.com/gtag/js?id=YOUR_GA4_ID';document.head.appendChild(s);window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;gtag('js',new Date());gtag('config','YOUR_GA4_ID',{anonymize_ip:true});window.sahibillTrack=(e,p)=>gtag('event',e,p||{})}
if(localStorage.getItem('sahibill_analytics_consent')==='yes')loadGA();
