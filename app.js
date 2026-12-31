const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'₹'+Math.round(n).toLocaleString('en-IN');
let NONPAY=[],PROCS=[],INSURERS=[],lastQuestionable=0,insurerPage=1;
const INSURERS_PER_PAGE=5;
const SAMPLE=[["Room rent (3 days)",3,6000,18000],["Doctor visit",3,1500,4500],["Gloves",10,50,500],["PPE Kit",2,800,1600],["Cotton and gauze",1,900,900],["CBC test",1,600,600],["CBC test",1,600,600],["Miscellaneous charges",1,3500,3500],["Pharmacy",1,4200,4200],["Nursing charges",3,1000,3100]];
function addRow(r=["",1,"",""]){const tr=document.createElement('tr');tr.innerHTML=`<td><input class="it" value="${esc(r[0])}"></td><td><input class="qt" type="number" value="${esc(r[1])}"></td><td><input class="rt" type="number" value="${esc(r[2])}"></td><td><input class="am" type="number" value="${esc(r[3])}"></td><td><button type="button" class="secondary removeRowBtn" aria-label="Remove row">✕</button></td>`;$('rows').appendChild(tr)}
function getRows(){return[...document.querySelectorAll('#rows tr')].map(tr=>({item:tr.querySelector('.it').value.trim(),qty:+tr.querySelector('.qt').value||0,rate:+tr.querySelector('.rt').value||0,amount:+tr.querySelector('.am').value||0})).filter(r=>r.item)}
function audit(rows,settings){const flags=[];let questionable=0;const seen={};
 rows.forEach(r=>{const low=r.item.toLowerCase();
  const hit=NONPAY.find(n=>n.aliases.some(a=>low.includes(a)));
  if(hit){const sev=settings.rider==='yes'?'Info':'Medium';flags.push({sev,title:r.item+' — possible non-payable ('+hit.irdai_list_general+')',amt:r.amount,why:hit.why_flagged+' '+hit.consumables_rider_note,ask:hit.what_to_ask_hospital});if(settings.rider!=='yes')questionable+=r.amount}
  const key=low+'|'+r.amount;if(seen[key]){flags.push({sev:'High',title:r.item+' — possible duplicate, verify with discharge summary',amt:r.amount,why:'Same item and amount appears more than once.',ask:'Please confirm dates/times for both entries.'});questionable+=r.amount}seen[key]=1;
  if(r.qty&&r.rate&&Math.abs(r.qty*r.rate-r.amount)>1){flags.push({sev:'High',title:r.item+' — arithmetic mismatch',amt:Math.abs(r.qty*r.rate-r.amount),why:`Qty × rate = ${money(r.qty*r.rate)} but amount is ${money(r.amount)}.`,ask:'Please correct or explain this line.'});questionable+=Math.abs(r.qty*r.rate-r.amount)}
  if(/miscellaneous|other charges|^consumables$/.test(low)){flags.push({sev:'Medium',title:r.item+' — vague lump sum',amt:r.amount,why:'Lumped entries are hard for insurers to verify.',ask:'Please provide full itemized breakup.'});questionable+=r.amount}
 });
 const hasPackage=rows.some(r=>/package/.test(r.item.toLowerCase()));
 if(hasPackage&&rows.some(r=>/\b(ot charges|operation theatre|surgeon fee|room rent)\b/.test(r.item.toLowerCase())))flags.push({sev:'Medium',title:'Possible package unbundling — verify',amt:0,why:'Package charge appears alongside separate OT/room/surgeon lines.',ask:'Please confirm what the package includes.'});
 const sum=rows.reduce((a,r)=>a+r.amount,0);
 if(settings.printedTotal&&Math.abs(sum-settings.printedTotal)>1)flags.push({sev:'High',title:'Bill total mismatch',amt:Math.abs(sum-settings.printedTotal),why:`Lines add to ${money(sum)}, printed total ${money(settings.printedTotal)}.`,ask:'Please re-issue corrected final bill.'});
 let roomDeduction=0;
 if(settings.actualRoom>settings.roomLimit&&settings.roomLimit>0){const ratio=settings.roomLimit/settings.actualRoom;const assoc=rows.filter(r=>/doctor|nursing|ot |operation|visit|consult/i.test(r.item)).reduce((a,r)=>a+r.amount,0);roomDeduction=assoc*(1-ratio);flags.push({sev:'High',title:'Room-rent proportionate deduction risk',amt:roomDeduction,why:`Eligible ratio ${Math.round(ratio*100)}%. Associated charges may reduce in same proportion; exclusions vary by policy wording.`,ask:'Check CIS/policy room-rent clause and exclusions.'})}
 return{flags,questionable,sum,roomDeduction}}
function runAudit(){const s={roomLimit:+$('roomLimit').value||0,actualRoom:+$('actualRoom').value||0,rider:$('rider').value,printedTotal:+$('printedTotal').value||0};
 const res=audit(getRows(),s);lastQuestionable=res.questionable;
 $('score').innerHTML=`<div>Bill lines total<br><b>${money(res.sum)}</b></div><div>Questionable items<br><b>${money(res.questionable)}</b></div><div>Possible room-rent deduction<br><b>${money(res.roomDeduction)}</b></div><div>Flags<br><b>${res.flags.length}</b></div>`;
 $('flags').innerHTML=res.flags.length?res.flags.map(f=>`<div class="flag ${f.sev}"><b>${esc(f.sev)}: ${esc(f.title)}</b> ${f.amt?money(f.amt):''}<br>${esc(f.why)}<br><i>Ask: ${esc(f.ask)}</i></div>`).join(''):'<p>No red flags found in entered rows. This is not a guarantee of claim approval.</p>';
 if(window.billparakhTrack)billparakhTrack('audit_run',{});
}
function parsePaste(){const lines=$('paste').value.split('\n').filter(Boolean);$('rows').innerHTML='';
 lines.forEach(l=>{const nums=l.match(/[\d,]+(?:\.\d+)?/g)||[];const amt=nums.length?+nums[nums.length-1].replace(/,/g,''):0;const item=l.replace(/[\d,]+(?:\.\d+)?/g,'').replace(/\s+/g,' ').trim();if(item)addRow([item,1,amt,amt])});runAudit()}
async function handleFile(input){const f=input.files[0];if(!f)return;if(f.size>15*1024*1024){alert('File too large (15 MB cap). Use paste/manual mode.');return}
 $('fileStatus').textContent='Reading locally in your browser — nothing is uploaded…';
 try{
  if(f.type==='application/pdf'){const lib=await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.2.67/build/pdf.min.mjs');lib.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.2.67/build/pdf.worker.min.mjs';const pdf=await lib.getDocument({data:await f.arrayBuffer()}).promise;let text='';for(let i=1;i<=Math.min(pdf.numPages,15);i++){const page=await pdf.getPage(i);const tc=await page.getTextContent();text+=tc.items.map(x=>x.str).join('\n')+'\n'}$('paste').value=text;$('fileStatus').textContent='PDF text extracted locally. Review rows, then audit.';parsePaste()}
  else{const T=await import('https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.esm.min.js');const{data}=await T.recognize(f,'eng',{logger:m=>{$('fileStatus').textContent='OCR in browser: '+Math.round((m.progress||0)*100)+'%'}});$('paste').value=data.text;parsePaste()}
 }catch(e){$('fileStatus').textContent='Could not read this file in browser. Please use paste/manual mode.'}}
function calcRoom(){const limit=+$('cLimit').value||0,actual=+$('cActual').value||0,assoc=+$('cAssoc').value||0,excl=+$('cExcl').value||0;if(!actual)return;const ratio=Math.min(1,limit/actual);const ded=assoc*(1-ratio);$('roomOut').textContent=`Eligible ratio ${Math.round(ratio*100)}%. Associated charges ${money(assoc)} may reduce by about ${money(ded)}. Excluded items ${money(excl)} treated per policy wording. Indicative only.`}
function calcCopay(){const bill=+$('pBill').value||0,copay=+$('pCopay').value||0,sub=+$('pSub').value||0,ded=+$('pDed').value||0;let admissible=sub?Math.min(bill,sub):bill;let patient=Math.min(admissible,ded)+(admissible-Math.min(admissible,ded))*copay/100+(bill-admissible);$('copayOut').textContent=`Indicative out-of-pocket about ${money(patient)} on bill ${money(bill)}. Order of deductible/co-pay varies by wording.`}
function letter(){const type=$('letterType').value;const amt=money(lastQuestionable);const today=new Date().toLocaleDateString('en-IN');
 const bodies={hospital:`To,\nHospital Billing Desk\nDate: ${today}\nSubject: Request for itemized clarification of hospital bill\n\nDear Sir/Madam,\nPlease clarify the flagged items amounting to approximately ${amt}, including itemized breakup, dates, and supporting records. Please also confirm package inclusions and any arithmetic corrections.\n\nThank you.`,insurer:`To,\nInsurer/TPA Claims Team\nDate: ${today}\nSubject: Request for reconsideration of deductions\n\nDear Sir/Madam,\nPlease reconsider deductions of approximately ${amt} with clause-wise reasons and calculation sheet. Supporting documents are attached.\n\nThank you.`,bima:`Bima Bharosa Filing Summary\nDate: ${today}\nIssue: Deduction/rejection clarification pending. Amount in question approximately ${amt}. Insurer GRO complaint date and response to be filled by user. Approach Bima Bharosa after 2 weeks without resolution, or if unhappy with insurer's reply. Request: clause-wise calculation and reconsideration.`,ombudsman:`Insurance Ombudsman Packet Checklist\n- Complaint form\n- Policy copy and CIS\n- Discharge summary and itemized bill\n- Deduction/rejection letter (${amt} in question)\n- GRO/Bima Bharosa correspondence\n- ID and bank details as required by official portal`};
 $('letterOut').value=bodies[type]}
function clearAll(){insurerPage=1;admD=null;disD=null;const so=$('stayOut');if(so)so.textContent='';const cp=$('calPanel');if(cp)cp.hidden=true;document.querySelectorAll('input,textarea').forEach(e=>{if(e.type!=='button')e.value=''});$('rows').innerHTML='';if(typeof renderInsurers==='function')renderInsurers();closeAllInfo(null);$('flags').innerHTML='';$('score').innerHTML='';lastQuestionable=0;addRow()}
async function init(){try{NONPAY=await(await fetch('data/non_payable_items.json')).json();PROCS=await(await fetch('data/procedure_estimates_india.json')).json();INSURERS=await(await fetch('data/insurer_grievance_directory.json')).json()}catch(e){}
 renderLookup();renderInsurers();
 $('procs').innerHTML=PROCS.map(p=>`<tr><td>${esc(p.procedure)}</td><td>${money(p.metro_corporate[0])}–${money(p.metro_corporate[1])}</td><td>${money(p.tier1_mid[0])}–${money(p.tier1_mid[1])}</td><td>${money(p.tier2_3_mid[0])}–${money(p.tier2_3_mid[1])}</td></tr>`).join('');
 addRow();addRow();addRow()}

const PAID_ITEMS=[["Room Rent","Generally payable up to your room-rent limit; above the limit, proportionate deduction may apply to associated charges."],
["Doctor Visit / Consultation","Generally payable during admission, subject to policy limits and room-rent proportionate deduction rules."],
["Nursing Charges","Generally payable during admission, subject to policy wording and limits."],
["Operation Theatre Charges","Generally payable for a covered procedure, subject to package terms and sub-limits."],
["Surgeon Fee","Generally payable for a covered procedure, subject to package terms and sub-limits."],
["Prescribed Medicines","Generally payable when prescribed and linked to the admission; keep prescriptions and pharmacy breakup."],
["Diagnostic Tests","Generally payable when advised by the treating doctor and linked to the admission."],
["ICU Charges","Generally payable up to the ICU/room limit in your policy wording."]];
const DEPENDS_ITEMS=[["Ambulance Charges","May be covered up to a fixed limit in some policies; check the ambulance clause in your wording."],
["Physiotherapy","May be covered during admission or under pre/post-hospitalization, depending on wording and doctor advice."],
["Diet / Food Charges","Patient diet may be part of room charges in some policies; attendant food is generally not payable."],
["Medical Equipment Rental","Coverage depends on policy wording, medical necessity and whether the item is reusable."],
["Blood Charges","Processing charges may be payable; donor-related charges depend on policy wording."],
["Implant / Stent","Generally linked to a covered procedure, but sub-limits and package terms may apply. Ask for implant sticker and MRP details."],
["Day-care Procedure","Covered only if the procedure is in the policy day-care list or meets the minimum-hours condition."],
["Alternative Treatment (AYUSH)","Coverage depends on policy wording, recognised institute and sub-limits."]];
let lookupFilter='all';
function lookupItems(){const paid=PAID_ITEMS.map(x=>({item:x[0],cat:'paid',badge:'Usually paid',detail:x[1]}));
 const dep=DEPENDS_ITEMS.map(x=>({item:x[0],cat:'depends',badge:'Depends',detail:x[1]}));
 const not=NONPAY.map(n=>({item:n.item,cat:'notpaid',badge:'Usually not paid',detail:n.why_flagged+' '+n.consumables_rider_note+' General list: '+n.irdai_list_general+'. Ask: '+n.what_to_ask_hospital}));
 return[...paid,...not,...dep].sort((a,b)=>a.item.localeCompare(b.item))}
function setFilter(f,btn){lookupFilter=f;document.querySelectorAll('.chip').forEach(c=>c.classList.toggle('active',c.dataset.filter===f));renderLookup()}
function closeAllInfo(except){document.querySelectorAll('.jargoninfo').forEach(b=>{if(b!==except)b.hidden=true});document.querySelectorAll('.jargonbtn').forEach(b=>{if(!except||b.getAttribute('aria-controls')!==except.id)b.setAttribute('aria-expanded','false')});const d=$('dependsInfo');if(d&&d!==except){d.hidden=true;const db=$('dependsInfoBtn');if(db)db.setAttribute('aria-expanded','false')}}
function toggleJargon(btn){const box=$(btn.getAttribute('aria-controls'));if(!box)return;const open=box.hidden;closeAllInfo(box);box.hidden=!open;btn.setAttribute('aria-expanded',String(open))}
function toggleDependsInfo(btn){const box=$('dependsInfo');const open=box.hidden;closeAllInfo(box);box.hidden=!open;btn.setAttribute('aria-expanded',String(open))}
function toggleDetail(btn){const row=btn.closest('.itemwrap');const det=row.querySelector('.itemdetail');const open=det.hidden;
 document.querySelectorAll('#lookup .itemdetail').forEach(d=>d.hidden=true);
 document.querySelectorAll('#lookup .eyebtn').forEach(b=>{b.textContent='👁';b.setAttribute('aria-expanded','false')});
 if(open){det.hidden=false;btn.textContent='🙈';btn.setAttribute('aria-expanded','true')}}
function renderLookup(){const q=($('lookupSearch').value||'').toLowerCase();
 const items=lookupItems().filter(x=>(lookupFilter==='all'||x.cat===lookupFilter)&&x.item.toLowerCase().includes(q));
 $('lookup').innerHTML=items.length?items.map(x=>`<div class="itemwrap"><div class="itemrow"><span class="itemname">${esc(x.item)}</span><span class="badge ${x.cat}">${esc(x.badge)}</span><button type="button" class="eyebtn" aria-label="Show details for ${esc(x.item)}" aria-expanded="false">👁</button></div><div class="itemdetail" hidden>${esc(x.detail)}</div></div>`).join(''):'<div class="itemrow">No item found. Try another search.</div>'}

function renderInsurers(){const el=$('insurerDirectory');if(!el)return;const q=(($('insurerSearch')||{}).value||'').trim().toLowerCase();
 const rows=INSURERS.filter(r=>r.insurer.toLowerCase().includes(q));
 const totalPages=Math.max(1,Math.ceil(rows.length/INSURERS_PER_PAGE));
 if(insurerPage>totalPages)insurerPage=totalPages;
 if(insurerPage<1)insurerPage=1;
 const start=(insurerPage-1)*INSURERS_PER_PAGE;
 const pageRows=rows.slice(start,start+INSURERS_PER_PAGE);
 el.innerHTML=pageRows.length?pageRows.map(r=>{
  const verified=r.verification_status==='verified';
  const portal=r.gro_portal_url?`<a href="${esc(r.gro_portal_url)}" target="_blank" rel="noopener noreferrer">Official grievance page</a>`:'Use insurer official grievance page';
  const email=r.gro_email?r.gro_email.split(';').map(e=>`<a href="mailto:${esc(e.trim())}">${esc(e.trim())}</a>`).join(', '):'—';
  const src=r.source_url?` · <a href="${esc(r.source_url)}" target="_blank" rel="noopener noreferrer">Source</a>`:'';
  return `<div class="itemwrap"><div class="itemrow"><span class="itemname">${esc(r.insurer)}</span><span class="badge ${verified?'paid':'depends'}">${verified?'Verified '+esc(r.last_verified):'Check official page'}</span></div><div class="itemdetail">${portal}<br>GRO email: ${email}<br>Helpline: ${esc(r.helpline||'—')}${src}</div></div>`}).join(''):'<div class="itemrow">No insurer found. Try another search.</div>';
 const showing=$('insurerShowing');
 if(showing)showing.textContent=rows.length?`Showing ${start+1}–${start+pageRows.length} of ${rows.length} insurer${rows.length===1?'':'s'}`:'Showing 0 insurers';
 const pager=$('insurerPager');
 if(pager){
  if(totalPages<=1){pager.innerHTML=''}
  else{
   let h=`<button type="button" class="secondary pagebtn" data-page="${insurerPage-1}" ${insurerPage===1?'disabled':''} aria-label="Previous page">‹ Previous</button>`;
   for(let i=1;i<=totalPages;i++)h+=`<button type="button" class="secondary pagebtn${i===insurerPage?' active':''}" data-page="${i}" ${i===insurerPage?'aria-current="page"':''} aria-label="Page ${i}">${i}</button>`;
   h+=`<button type="button" class="secondary pagebtn" data-page="${insurerPage+1}" ${insurerPage===totalPages?'disabled':''} aria-label="Next page">Next ›</button>`;
   pager.innerHTML=h;
  }
 }
}

// Admission / discharge calendar picker
let admD=null,disD=null,pickWhich='adm';
const fmtD=d=>d?String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0')+'/'+d.getFullYear():'';
const parseD=s=>{const m=String(s||'').trim().match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);if(!m)return null;const d=new Date(+m[3],+m[2]-1,+m[1]);return(d.getFullYear()===+m[3]&&d.getMonth()===+m[2]-1&&d.getDate()===+m[1])?d:null};
function syncDates(){$('admDate').value=fmtD(admD);$('disDate').value=fmtD(disD);
 if(admD&&disD){const nights=Math.round((disD-admD)/86400000);$('stayOut').textContent=`Stay: ${nights} night${nights===1?'':'s'} / ${nights+1} calendar day${nights===0?'':'s'} (${fmtD(admD)} to ${fmtD(disD)}).`}
 else $('stayOut').textContent=admD||disD?'Select both admission and discharge dates to see stay duration.':''}
function openPicker(which){pickWhich=which;const cur=(which==='adm'?admD:disD)||admD||new Date();
 $('calTitle').textContent=which==='adm'?'Select admission date':'Select discharge date';
 $('calMonth').innerHTML=['January','February','March','April','May','June','July','August','September','October','November','December'].map((m,i)=>`<option value="${i}"${i===cur.getMonth()?' selected':''}>${m}</option>`).join('');
 $('calYear').value=cur.getFullYear();$('calSearch').value=fmtD(which==='adm'?admD:disD);$('calMsg').textContent='';
 $('calPanel').hidden=false;renderCal()}
function closePicker(){$('calPanel').hidden=true}
function validPick(d){if(pickWhich==='adm'&&disD&&d>disD)return false;if(pickWhich==='dis'&&admD&&d<admD)return false;return true}
function renderCal(){const y=+$('calYear').value||new Date().getFullYear(),m=+$('calMonth').value;
 const first=new Date(y,m,1).getDay(),days=new Date(y,m+1,0).getDate();let h='';
 for(let i=0;i<first;i++)h+='<span class="blank"></span>';
 for(let d=1;d<=days;d++){const dt=new Date(y,m,d);const sel=(admD&&dt.getTime()===admD.getTime())||(disD&&dt.getTime()===disD.getTime());
  const inr=admD&&disD&&dt>admD&&dt<disD;
  h+=`<button type="button" class="${sel?'sel':inr?'inrange':''}" ${validPick(dt)?'':'disabled'} data-day="${d}" data-month="${m}" data-year="${y}">${d}</button>`}
 $('calGrid').innerHTML=h}
function pickDay(y,m,d){const dt=new Date(y,m,d);if(!validPick(dt)){$('calMsg').textContent='Discharge date admission se pehle nahi ho sakti.';return}
 if(pickWhich==='adm')admD=dt;else disD=dt;syncDates();renderCal();
 if(pickWhich==='adm'&&!disD)openPicker('dis');else closePicker()}
function searchCal(){const dt=parseD($('calSearch').value);
 if(!dt){$('calMsg').textContent='Sahi date likho: DD/MM/YYYY (jaise 20/12/2026).';return}
 if(!validPick(dt)){$('calMsg').textContent='Discharge date admission se pehle nahi ho sakti.';return}
 $('calMonth').value=dt.getMonth();$('calYear').value=dt.getFullYear();pickDay(dt.getFullYear(),dt.getMonth(),dt.getDate())}
function typedDate(which){const el=$(which==='adm'?'admDate':'disDate');if(!el.value.trim()){if(which==='adm')admD=null;else disD=null;syncDates();return}
 const dt=parseD(el.value);if(!dt){$('stayOut').textContent='Sahi date likho: DD/MM/YYYY.';return}
 if(which==='adm'&&disD&&dt>disD){$('stayOut').textContent='Admission date discharge ke baad nahi ho sakti.';el.value=fmtD(admD);return}
 if(which==='dis'&&admD&&dt<admD){$('stayOut').textContent='Discharge date admission se pehle nahi ho sakti.';el.value=fmtD(disD);return}
 if(which==='adm')admD=dt;else disD=dt;syncDates()}

function bindUI(){if(window.__billparakhBound)return;window.__billparakhBound=true;
 const on=(id,ev,fn)=>{const el=$(id);if(el)el.addEventListener(ev,fn)};
 on('clearAllBtn','click',clearAll);
 on('sampleBtn','click',()=>{$('rows').innerHTML='';SAMPLE.forEach(addRow);$('printedTotal').value=37500;runAudit()});
 on('fileInput','change',e=>handleFile(e.target));
 on('parsePasteBtn','click',parsePaste);
 on('addRowBtn','click',()=>addRow());
 on('closePickerBtn','click',closePicker);
 on('calMonth','change',renderCal);on('calYear','change',renderCal);
 on('searchCalBtn','click',searchCal);
 on('runAuditBtn','click',runAudit);on('calcRoomBtn','click',calcRoom);on('calcCopayBtn','click',calcCopay);
 on('letterBtn','click',letter);
 on('copyLetterBtn','click',()=>{if(navigator.clipboard)navigator.clipboard.writeText($('letterOut').value)});
 on('printBtn','click',()=>window.print());
 on('lookupSearch','input',renderLookup);
 on('insurerSearch','input',()=>{insurerPage=1;renderInsurers()});
 on('dependsInfoBtn','click',e=>toggleDependsInfo(e.currentTarget));
 document.addEventListener('click',e=>{const b=e.target.closest('.jargonbtn');if(b){e.preventDefault();toggleJargon(b)}});
 document.querySelectorAll('[data-picker]').forEach(b=>b.addEventListener('click',()=>openPicker(b.dataset.picker)));
 document.querySelectorAll('.chip').forEach(b=>b.addEventListener('click',()=>setFilter(b.dataset.filter,b)));
 $('rows').addEventListener('click',e=>{const b=e.target.closest('.removeRowBtn');if(b)b.closest('tr').remove()});
 $('lookup').addEventListener('click',e=>{const b=e.target.closest('.eyebtn');if(b)toggleDetail(b)});
 const ip=$('insurerPager');if(ip)ip.addEventListener('click',e=>{const b=e.target.closest('button[data-page]');if(b&&!b.disabled){insurerPage=+b.dataset.page;renderInsurers()}});
 $('calGrid').addEventListener('click',e=>{const b=e.target.closest('button[data-day]');if(b&&!b.disabled)pickDay(+b.dataset.year,+b.dataset.month,+b.dataset.day)});
 $('admDate').addEventListener('change',()=>typedDate('adm'));
 $('disDate').addEventListener('change',()=>typedDate('dis'));
}
document.addEventListener('DOMContentLoaded',()=>{bindUI();init()});
if(typeof module!=='undefined')module.exports={audit,esc};
