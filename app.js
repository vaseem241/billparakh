const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'₹'+Math.round(n).toLocaleString('en-IN');
let NONPAY=[],PROCS=[],lastQuestionable=0;
const SAMPLE=[["Room rent (3 days)",3,6000,18000],["Doctor visit",3,1500,4500],["Gloves",10,50,500],["PPE Kit",2,800,1600],["Cotton and gauze",1,900,900],["CBC test",1,600,600],["CBC test",1,600,600],["Miscellaneous charges",1,3500,3500],["Pharmacy",1,4200,4200],["Nursing charges",3,1000,3100]];
function addRow(r=["",1,"",""]){const tr=document.createElement('tr');tr.innerHTML=`<td><input class="it" value="${esc(r[0])}"></td><td><input class="qt" type="number" value="${esc(r[1])}"></td><td><input class="rt" type="number" value="${esc(r[2])}"></td><td><input class="am" type="number" value="${esc(r[3])}"></td><td><button class="secondary" onclick="this.closest('tr').remove()">✕</button></td>`;$('rows').appendChild(tr)}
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
 const bodies={hospital:`To,\nHospital Billing Desk\nDate: ${today}\nSubject: Request for itemized clarification of hospital bill\n\nDear Sir/Madam,\nPlease clarify the flagged items amounting to approximately ${amt}, including itemized breakup, dates, and supporting records. Please also confirm package inclusions and any arithmetic corrections.\n\nThank you.`,insurer:`To,\nInsurer/TPA Claims Team\nDate: ${today}\nSubject: Request for reconsideration of deductions\n\nDear Sir/Madam,\nPlease reconsider deductions of approximately ${amt} with clause-wise reasons and calculation sheet. Supporting documents are attached.\n\nThank you.`,bima:`Bima Bharosa Filing Summary\nDate: ${today}\nIssue: Deduction/rejection clarification pending. Amount in question approximately ${amt}. Insurer GRO complaint date and response to be filled by user. Request: clause-wise calculation and reconsideration.`,ombudsman:`Insurance Ombudsman Packet Checklist\n- Complaint form\n- Policy copy and CIS\n- Discharge summary and itemized bill\n- Deduction/rejection letter (${amt} in question)\n- GRO/Bima Bharosa correspondence\n- ID and bank details as required by official portal`};
 $('letterOut').value=bodies[type]}
function clearAll(){document.querySelectorAll('input,textarea').forEach(e=>{if(e.type!=='button')e.value=''});$('rows').innerHTML='';$('flags').innerHTML='';$('score').innerHTML='';lastQuestionable=0;addRow()}
async function init(){try{NONPAY=await(await fetch('data/non_payable_items.json')).json();PROCS=await(await fetch('data/procedure_estimates_india.json')).json()}catch(e){}
 $('lookup').innerHTML=NONPAY.map(n=>`<tr><td>${esc(n.item)}</td><td>${esc(n.irdai_list_general)}</td><td>${esc(n.why_flagged)}</td></tr>`).join('');
 $('procs').innerHTML=PROCS.map(p=>`<tr><td>${esc(p.procedure)}</td><td>${money(p.metro_corporate[0])}–${money(p.metro_corporate[1])}</td><td>${money(p.tier1_mid[0])}–${money(p.tier1_mid[1])}</td><td>${money(p.tier2_3_mid[0])}–${money(p.tier2_3_mid[1])}</td></tr>`).join('');
 addRow();addRow();addRow()}
document.addEventListener('DOMContentLoaded',init);
if(typeof module!=='undefined')module.exports={audit,esc};
