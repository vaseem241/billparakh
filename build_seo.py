import os,json
BASE='https://vaseem241.github.io/billparakh/'
TOPICS=[("non-payable-items-health-insurance","Non-payable items in health insurance","Gloves, cotton, PPE and other consumables are typically non-payable unless a rider applies. Check your CIS and ask for itemized breakup."),
("room-rent-proportionate-deduction","Room rent proportionate deduction explained","If actual room rent exceeds your limit, associated charges may reduce in the same proportion. Exclusions vary by wording."),
("health-claim-rejected-what-to-do","Health claim rejected — what to do","Get clause-wise reasons, then hospital clarification, insurer reconsideration, GRO, Bima Bharosa after 2 weeks without resolution, Ombudsman up to Rs 50 lakh."),
("bima-bharosa-complaint-guide","Bima Bharosa complaint guide","Escalate after 2 weeks without resolution, or if unhappy with insurer's reply. Keep policy, bill, discharge summary and rejection letter ready."),
("insurance-ombudsman-guide","Insurance Ombudsman guide","Eligible claims up to Rs 50 lakh. Use official Council portal and attach complete correspondence."),
("consumables-rider-health-insurance","Consumables rider — is it worth checking","A rider may cover non-payable consumables. Compare premium and wording before deciding."),
("duplicate-charges-hospital-bill","Duplicate charges in hospital bill","Same test/item repeated may be genuine or duplicate. Verify dates with discharge summary."),
("hospital-bill-arithmetic-errors","Arithmetic errors in hospital bills","Check qty x rate and line total vs printed total before discharge payment."),
("waiting-period-health-insurance","Waiting period in health insurance","PED and specific disease waiting periods are in your CIS. Declare past diseases honestly."),
("copay-health-insurance-explained","Co-pay in health insurance explained","Co-pay means you pay a percentage of admissible claim. Check age/zone/non-network triggers."),
("disease-sub-limits","Disease-wise sub-limits explained","Cataract, knee and other caps can limit payable amount even with high sum insured."),
("cashless-vs-reimbursement","Cashless vs reimbursement claims","Network cashless needs pre-auth; reimbursement needs complete original documents."),
("tpa-claim-documents-checklist","TPA claim documents checklist","Discharge summary, itemized bill, receipts, prescriptions, reports and policy copy."),
("package-billing-hospital","Package billing vs open billing","Confirm package inclusions in writing; separate OT/room charges alongside package need clarification."),
("implant-sticker-bill","Implant sticker and batch details","Ask for implant sticker, batch and MRP details for pharmacy/implant lines."),
("pre-post-hospitalization-expenses","Pre and post hospitalization expenses","30/60/90 day windows vary by policy. Keep prescriptions and bills linked to admission."),
("claim-settlement-ratio","How to read claim settlement ratio","Use it with complaint data and wording, never as sole reason to choose a policy."),
("health-insurance-checklist-before-buying","Health insurance checklist before buying","Room rent, co-pay, consumables, sub-limits, waiting period, restore benefit and PED declaration."),
("term-insurance-checklist","Term insurance checklist","Cover multiple of income, claim process, riders, smoker declaration and nominee details."),
("hospital-bill-dispute-letter","Hospital bill dispute letter format","Respectful neutral letter asking itemized clarification and arithmetic correction."),
("insurer-grievance-escalation","Insurer grievance escalation steps","Hospital, insurer/TPA, GRO, Bima Bharosa, Ombudsman — keep dates and references."),
("miscellaneous-charges-hospital-bill","Miscellaneous charges in hospital bill","Vague lump sums should be broken into items before claim submission.")]
os.makedirs('pages',exist_ok=True);urls=[BASE]
for slug,title,body in TOPICS:
 html=f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{title} — BillParakh</title><meta name="description" content="{body[:150]}"><link rel="canonical" href="{BASE}pages/{slug}.html"><link rel="stylesheet" href="../styles.css"></head><body><main><section><h1>{title}</h1><p>{body}</p><p>Use the free zero-upload <a href="../index.html">BillParakh checker</a> to flag possible issues in your own bill. Educational information only, not legal/medical/financial advice. Verify against policy wording and official portals.</p></section></main></body></html>"""
 open(f'pages/{slug}.html','w').write(html);urls.append(BASE+'pages/'+slug+'.html')
for p in ['privacy','about','terms','disclaimer','corrections','contact']:urls.append(BASE+p+'.html')
sm='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+'\n'.join(f'<url><loc>{u}</loc></url>' for u in urls)+'\n</urlset>\n'
open('sitemap.xml','w').write(sm);print('pages',len(TOPICS),'sitemap',len(urls))
