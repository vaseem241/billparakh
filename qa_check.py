import json,os,sys
errs=[]
for f in ['index.html','app.js','styles.css','analytics.js','privacy.html','404.html','robots.txt','sitemap.xml','googlebd0121be29c00c77.html']:
 if not os.path.exists(f):errs.append('missing '+f)
np=json.load(open('data/non_payable_items.json'))
if len(np)<35:errs.append('nonpayable <35')
for n in np:
 if n['verification_status'] not in ('verified','needs_manual_check'):errs.append('bad status')
procs=json.load(open('data/procedure_estimates_india.json'))
if len(procs)<15:errs.append('procs <15')
pages=len([f for f in os.listdir('pages') if f.endswith('.html')])
if pages<20:errs.append('seo pages <20')
html=open('index.html').read();js=open('app.js').read()
for bad in ['guaranteed refund','will overturn','fraud hospital','scam']:
 if bad in html.lower():errs.append('banned phrase '+bad)
if 'localStorage.setItem' in js:errs.append('bill storage risk')
print('QA', 'FAILED '+str(errs) if errs else f'PASSED nonpayable={len(np)} procs={len(procs)} seo={pages}')
sys.exit(1 if errs else 0)
