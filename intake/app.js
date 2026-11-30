import {validateStep,amount,isPerson,isBusiness,hasBusiness,SOURCES} from './screening.js';
import {DEBT_RANGES,debtRange,monthlyRanges,monthlyRange} from './screening.js';
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>v===null?'Not provided':new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(v);
const STEPS=['Your situation','Location','Your priorities','Your debts','Income & budget','Property & assets','Time-sensitive issues','Special circumstances','Filing history','Review & finish'];
const STATES=['Alabama','Alaska','Arizona','Arkansas','California','Colorado','Connecticut','Delaware','District of Columbia','Florida','Georgia','Hawaii','Idaho','Illinois','Indiana','Iowa','Kansas','Kentucky','Louisiana','Maine','Maryland','Massachusetts','Michigan','Minnesota','Mississippi','Missouri','Montana','Nebraska','Nevada','New Hampshire','New Jersey','New Mexico','New York','North Carolina','North Dakota','Ohio','Oklahoma','Oregon','Pennsylvania','Rhode Island','South Carolina','South Dakota','Tennessee','Texas','Utah','Vermont','Virginia','Washington','West Virginia','Wisconsin','Wyoming','American Samoa','Guam','Northern Mariana Islands','Puerto Rico','U.S. Virgin Islands','Outside the United States / not sure'];
const YES=[['yes','Yes'],['no','No'],['unsure','I’m not sure']];
const PROFILE=[['individual','Myself','Personal debts and finances.'],['joint','Myself and my spouse','Explore a possible joint individual filing.'],['sole','My sole proprietorship','A business I own without a separate legal entity.'],['llc','An LLC or corporation','A separately organized business entity.'],['partnership','A partnership','A business organized as a partnership.'],['nonprofit','A nonprofit organization','A separately organized nonprofit entity.'],['special','A specialized situation','A municipality, regulated financial entity or cross-border matter.']];
const DEBT_TYPES=[['credit','Credit cards or personal loans'],['medical','Medical bills'],['secured','Mortgage, vehicle or other secured loans'],['business','Business or vendor obligations'],['tax','Tax obligations'],['support','Child support or alimony'],['student','Education loans'],['fines','Court fines or restitution'],['unsure','I’m not sure']];
const URGENCY=[['foreclosure','Foreclosure or a scheduled property sale'],['repossession','Vehicle or equipment repossession'],['garnishment','Wage garnishment or a frozen account'],['lawsuit','A lawsuit, judgment or court deadline'],['business','Business shutdown, payroll or critical supplier pressure'],['none','None of these right now'],['unsure','I’m not sure']];
let answers={},current=0,maxVisited=0,editing=false,finished=false,view='landing',primaryInView=true;
const checked=(k,v)=>Array.isArray(answers[k])?answers[k].includes(v):answers[k]===v;
function choices(name,title,options,{multi=false,help='',one=false,compact=false}={}){
 return `<fieldset class="field-group" data-field="${name}"><legend>${title}${help?`<span class="field-help">${help}</span>`:''}</legend><div class="choices ${one?'one-column':''} ${compact?'compact':''}">${options.map(([value,label,detail])=>`<label class="choice"><input type="${multi?'checkbox':'radio'}" name="${name}" value="${esc(value)}" ${checked(name,value)?'checked':''}><span><strong>${label}</strong>${detail?`<small>${detail}</small>`:''}</span>${detail?'<span class="choice-arrow" aria-hidden="true">↗</span>':''}</label>`).join('')}</div></fieldset>`;
}
function selectField(name,title,options,{help='',optional=false}={}){
 return `<label class="input-wrap" data-field="${name}" for="field-${name}"><span class="input-label">${title}${optional?'<span class="optional">Optional</span>':''}</span><select id="field-${name}" name="${name}"><option value="">Select an answer</option>${options.map(option=>{const [v,label]=Array.isArray(option)?option:[option,option];return `<option value="${esc(v)}" ${answers[name]===String(v)?'selected':''}>${esc(label)}</option>`;}).join('')}</select>${help?`<span class="field-help">${help}</span>`:''}</label>`;
}
const callout=s=>`<div class="question-callout">${s}</div>`;
function rangeOptions(kind){return kind==='monthly'?monthlyRanges(answers):DEBT_RANGES;}
function rangeSlider(name,title,help,kind='debt'){
 const options=rangeOptions(kind),index=Math.max(0,options.findIndex(r=>r.value===answers[name])),selected=options[index],monthly=kind==='monthly';
 return `<div class="input-wrap debt-slider" data-field="${name}"><label class="input-label" for="field-${name}">${title}<span class="optional">Optional range</span></label><output class="debt-range-value" id="value-${name}" for="field-${name}">${esc(selected.label)}</output><input type="range" id="field-${name}" name="${name}" data-range-kind="${kind}" min="0" max="${options.length-1}" step="1" value="${index}" aria-valuetext="${esc(selected.label)}" aria-describedby="help-${name}"><div class="debt-range-scale" aria-hidden="true"><span>Not sure${monthly?'<br>then $0':'<br>then &lt; $1k'}</span><span>${monthly?(isBusiness(answers)?'Over $250k / month':'Over $25k / month'):'Over $1 million'}</span></div><p class="field-help" id="help-${name}">${help} ${monthly?'Choose a monthly range, including $0 if there is none.':'Choose a range, starting at less than $1,000.'} The far-left position means “Not sure yet.”</p></div>`;
}
const debtSlider=(name,title,help)=>rangeSlider(name,title,help);
const monthlySlider=(name,title,help)=>rangeSlider(name,title,help,'monthly');
function stepContent(){
 const person=isPerson(answers),business=isBusiness(answers),owner=hasBusiness(answers);
 switch(current){
 case 0:return ['Let’s start with you.','Who are you exploring options for? This helps us ask questions that fit your situation.',choices('profile','I’m here for…',PROFILE,{one:true})+callout('Please do not enter names, account numbers, Social Security numbers or other identifying information.'+(Object.keys(answers).length>1?' Changing this answer clears the later answers so we can start the correct path.':''))];
 case 1:return ['Where are you based?','Location affects venue and property exemptions. We ask only for a state or territory, not your address.',(answers.profile==='special'?selectField('specialKind','Which description is closest?',[['municipality','Municipal or public entity'],['regulated','Bank, insurer, broker or other regulated financial business'],['foreign','Foreign debtor or cross-border proceeding'],['other','Another specialized situation']]):'')+choices('nexus','Do you or the entity have a residence, domicile, business location or property in the U.S.?',YES,{one:true})+selectField('state','Primary state or territory',STATES,{help:'If there is no U.S. location, select “Outside the United States / not sure.”'})+choices('moved',person?'Have you moved between states in the last two years?':'Has the principal location changed states in the last two years?',YES,{one:true})];
 case 2:return ['What matters most right now?','There is no “right” answer. Your priority helps frame the conversation with an attorney.',choices('goal','My main priority is…',owner?[['continue','Keep the business moving','Explore a restructuring, sale or other path that preserves value.'],['close','Wind down in an orderly way','Understand options for closing and resolving business obligations.'],['unsure','Understand my options','I need help figuring out a practical direction.']]:[['relief','Get relief from overwhelming debt','Understand options for eligible debts and a financial reset.'],['protect','Protect property and catch up','Explore ways to address arrears on a home, car or other property.'],['unsure','Understand my options','I need help comparing the available routes.']],{one:true})+callout('A stated goal does not guarantee a legal outcome. For example, keeping property depends on liens, exemptions, payments and the full case facts.')];
 case 3:return ['Let’s outline the debt.','Slide to an approximate range, from less than $1,000 to over $1 million. If you’re unsure, leave the slider at “Not sure yet.” Unknown amounts are never treated as zero.',`<div class="input-grid">${debtSlider('secured','Approximate secured debt','Loans tied to collateral, such as a mortgage, vehicle or equipment.')}${debtSlider('unsecured','Approximate unsecured debt','Obligations without collateral, such as many credit cards or vendor bills.')}</div>`+choices('debtNature','What is the overall nature of the debts?',[['consumer','Mostly personal / consumer'],['business','Mostly business-related'],['mixed','A mix of both'],['unsure','I’m not sure']])+choices('debtTypes','Which kinds of debt are involved?',DEBT_TYPES,{multi:true,help:'Select all that apply. Choose “I’m not sure” by itself if you cannot identify the types.'})+(owner?choices('guarantee','Are any business debts personally guaranteed by an owner?',YES,{one:true}):'')];
 case 4:return ['A picture of the monthly budget.','Choose approximate monthly ranges. Use $0 for none or leave “Not sure yet” selected. Your summary shows a possible budget range, not an exact balance or a bankruptcy means-test result.',choices('regular',business?'Does the business have ongoing revenue?':'Do you have income you can reasonably expect to continue?',[['yes','Yes, reasonably consistent'],['variable','Yes, but variable or seasonal'],['no','No current ongoing income'],['unsure','I’m not sure']])+`<div class="input-grid">${monthlySlider('income',business?'Monthly business receipts':'Monthly take-home income',business?'Use approximate cash receipts before operating expenses.':'For a possible joint case, include both spouses’ household take-home income.')}${monthlySlider('expenses',business?'Monthly operating costs':'Monthly essential expenses',business?'Use ordinary ongoing operating costs.':'Use a consistent household budget, including regular housing, food and transport costs.')}</div>`+(person?`<div class="input-grid">${selectField('household','Household size',Array.from({length:20},(_,i)=>[String(i+1),i===19?'20 or more':String(i+1)]))}${monthlySlider('averageIncome','Six-month average gross monthly income','Before deductions; an optional starting figure for counsel, not a means-test result.')}</div>`:'')+callout('Do not count the same expense twice. An attorney must reconcile secured payments, taxes, dependents and allowable expenses under the applicable rules.')];
 case 5:return ['What would you like to protect?','Property values, loans and exemptions can change the analysis. We will flag questions for your attorney rather than assume an asset is protected.',choices('property',business?'Does the entity own real estate?':'Do you own a home or other real estate?',[[ 'home',business?'Yes, including residential property':'Yes, my home'],['other','Yes, other real estate'],['none','No real estate'],['unsure','I’m not sure']])+choices('arrears','Are you behind on a secured loan for property you want to keep?',YES,{one:true,help:'For example: a mortgage, car loan or equipment financing.'})+choices('assets','Are there other significant assets or equity that need protection?',YES,{one:true,help:'For example: investments, valuable equipment, ownership interests or a possible legal claim.'})];
 case 6:return ['Is anything time-sensitive?','A pending deadline deserves prompt advice. This intake does not stop collections or protect you from a scheduled sale.',choices('urgency','Are any of these happening?',URGENCY,{multi:true,one:true,help:'Select all that apply, or choose “None” or “I’m not sure” by itself.'})+`<label class="input-wrap" data-field="deadline" for="field-deadline"><span class="input-label">Earliest known action or court date <span class="optional">Optional</span></span><input type="date" id="field-deadline" name="deadline" value="${esc(answers.deadline)}"><span class="field-help">An attorney should verify the date, time and available response. Do not wait for this intake if an action is imminent.</span></label>`];
 case 7:return ['A few details that can change the route.','Special operations, cross-border matters and recent transactions may need a closer look.',choices('farm','Does this involve a family farming or commercial fishing operation?',[['farmer','Family farming'],['fisher','Family commercial fishing'],['no','Neither'],['unsure','I’m not sure']])+choices('foreign','Are there related foreign insolvency proceedings or significant assets outside the U.S.?',YES,{one:true})+choices('transfers','In the last two years, have there been substantial asset transfers, insider payments or major new borrowing?',YES,{one:true,help:'This is a review flag, not a finding of wrongdoing.'})+(owner?choices('singleProperty','Does a single real-estate property or project generate substantially all business income?',YES,{one:true}):'')];
 case 8:return ['Have there been previous filings?','Case history can affect eligibility, discharge and available protections. If you do not know the timing or outcome, choose “I’m not sure.”',choices('prior',person?'Have you received a bankruptcy discharge before?':'Has the entity had a previous bankruptcy case?',[['recent',person?'Yes, within the last eight years':'Yes, within the last eight years'],['older','Yes, more than eight years ago'],['no','No'],['unsure','I’m not sure']],{one:true})+choices('dismissed','Was a bankruptcy case dismissed in the last 180 days?',YES,{one:true,help:'The reason for dismissal matters. We will not infer a filing bar from this answer alone.'})+(person?choices('counseling','Have you completed approved pre-filing credit counseling within the last 180 days?',YES,{one:true}):'')+callout(person?'Credit counseling before a filing and debtor education after a filing are different requirements. An attorney should confirm timing and any exception.':'A business case does not automatically protect individual owners or resolve their personal obligations. Each debtor needs its own analysis.')];
 case 9:return ['Your picture, brought together.','Take a moment to check the answers below. You can edit any section before creating your consultation summary.',reviewHTML(true)+`<label class="acknowledge" data-field="acknowledge"><input type="checkbox" id="acknowledge" name="acknowledge" value="yes"><span>I understand that this is an educational screen, not an eligibility decision or a recommendation to file. My answers will not be sent to an attorney, and completing this intake will not file a bankruptcy case.</span></label>`];
 }
}
const FIELD_LABELS={profile:'Who the intake is for',nexus:'U.S. connection',state:'State / territory',moved:'Interstate move / location change',specialKind:'Specialized context',goal:'Main priority',secured:'Secured debt estimate',unsecured:'Unsecured debt estimate',debtNature:'Nature of debt',debtTypes:'Debt types',guarantee:'Personal guarantees',regular:'Ongoing income / revenue',income:'Monthly net income / receipts',expenses:'Monthly expenses / operating costs',household:'Household size',averageIncome:'Six-month gross monthly average',property:'Real estate',arrears:'Secured-loan arrears',assets:'Other significant assets / equity',urgency:'Time-sensitive issues',deadline:'Earliest known action date',farm:'Family farm / fishing operation',foreign:'Foreign proceedings / assets',transfers:'Recent transfers / insider payments / borrowing',singleProperty:'Single-property income',prior:'Prior discharge / case',dismissed:'Dismissal in last 180 days',counseling:'Approved counseling in last 180 days'};
const FIELDS=[['profile'],['nexus','state','moved','specialKind'],['goal'],['secured','unsecured','debtNature','debtTypes','guarantee'],['regular','income','expenses','household','averageIncome'],['property','arrears','assets'],['urgency','deadline'],['farm','foreign','transfers','singleProperty'],['prior','dismissed','counseling']];
const VALUES={yes:'Yes',no:'No',unsure:'Not sure',individual:'Individual',joint:'Individual + spouse',sole:'Sole proprietor',llc:'LLC / corporation',partnership:'Partnership',nonprofit:'Nonprofit entity',special:'Specialized situation',municipality:'Municipal entity',regulated:'Regulated financial entity',foreign:'Cross-border situation',other:'Other / non-home real estate',relief:'Explore relief from debt',protect:'Protect property / catch up',continue:'Explore business continuity',close:'Explore an orderly wind-down',consumer:'Mostly consumer',business:'Business-related / business pressure',mixed:'Mixed',variable:'Variable / seasonal',home:'Home / residential property',none:'None',farmer:'Family farming',fisher:'Family fishing',recent:'Within the last eight years',older:'More than eight years ago'};
const moneyFields=['secured','unsecured','income','expenses','averageIncome'];
function pretty(key,value){
 if(['secured','unsecured'].includes(key)&&debtRange(value))return debtRange(value).label;
 if(['income','expenses','averageIncome'].includes(key)&&monthlyRange(value))return monthlyRange(value).label;
 if(value===undefined||value==='')return 'Not provided';
 if(moneyFields.includes(key))return money(amount(value));
 if(Array.isArray(value)){const options=key==='urgency'?URGENCY:DEBT_TYPES;return value.map(v=>options.find(o=>o[0]===v)?.[1]||VALUES[v]||v).join('; ');}
 return VALUES[value]||String(value);
}
function applicableFields(i){return FIELDS[i].filter(k=>!(k==='specialKind'&&answers.profile!=='special')&&!(['guarantee','singleProperty'].includes(k)&&!hasBusiness(answers))&&!(['household','averageIncome','counseling'].includes(k)&&!isPerson(answers)));}
function summaryFields(i){return applicableFields(i).filter(k=>answers[k]!==undefined&&(answers[k]!==''||moneyFields.includes(k))&&(!Array.isArray(answers[k])||answers[k].length));}
function reviewHTML(editable){return FIELDS.map((_,i)=>`<section class="review-block"><div class="review-block-head"><h3>${i+1}. ${STEPS[i]}</h3>${editable?`<button type="button" data-edit="${i}" aria-label="Edit ${STEPS[i]}">Edit ↗</button>`:''}</div><dl class="review-items">${(editable?applicableFields(i):summaryFields(i)).map(k=>`<div><dt>${esc(FIELD_LABELS[k])}</dt><dd>${esc(pretty(k,answers[k]))}</dd></div>`).join('')}</dl></section>`).join('');}
function showView(next){view=next;for(const id of ['landing','intake','results'])$(id).hidden=id!==next;document.querySelector('.site-footer').hidden=next!=='landing';syncFloatingSurvey();}
function focusHeading(){requestAnimationFrame(()=>{const heading=view==='intake'?$('question-title'):$('result-title');heading?.focus({preventScroll:true});(view==='intake'?$('intake'):$('results')).scrollIntoView({behavior:'instant',block:'start'});});}
function renderStep(){
 showView('intake');const [title,intro,html]=stepContent();
 $('step-indicator').textContent=`Step ${current+1} of ${STEPS.length}`;$('progress-text').textContent=STEPS[current];$('progress').setAttribute('aria-valuenow',current+1);$('progress-fill').style.width=`${(current+1)/STEPS.length*100}%`;
 $('step-list').innerHTML=STEPS.map((s,i)=>`<li><button type="button" class="step-link ${i===current?'current':i<current||i<=maxVisited?'done':''}" data-step="${i}" ${i>maxVisited?'disabled':''} ${i===current?'aria-current="step"':''} aria-label="Step ${i+1}: ${s}"><span class="step-circle" aria-hidden="true">${i<current?'✓':i+1}</span><span class="step-label">${s}</span></button></li>`).join('');
 $('question-content').innerHTML=`<div class="question-enter"><p class="question-overline">${current===9?'READY FOR YOUR NEXT STEP':'YOUR SITUATION, IN CONTEXT'}</p><h1 class="question-title" id="question-title" tabindex="-1">${title}</h1><p class="question-intro">${intro}</p>${html}</div>`;
 $('form-error').hidden=true;$('back').textContent=current===0?'← Overview':'← Back';$('continue').innerHTML=current===9?'Create my summary <span aria-hidden="true">↗</span>':editing?'Save changes <span aria-hidden="true">✓</span>':'Continue <span aria-hidden="true">→</span>';
 $('intake-form').querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>editStep(+b.dataset.edit));
 $('step-list').querySelectorAll('button:not(:disabled)').forEach(b=>b.onclick=()=>{readForm();current=+b.dataset.step;editing=false;renderStep();focusHeading();});
 focusHeading();
}
function readForm(){
 if(current===9)return;
 const form=$('intake-form'),fd=new FormData(form),oldProfile=answers.profile;
 const keys=FIELDS[current];
 if(current===0&&oldProfile&&fd.get('profile')!==oldProfile){answers={};maxVisited=0;editing=false;finished=false;}
 for(const key of keys){
  if(['debtTypes','urgency'].includes(key)){answers[key]=fd.getAll(key);continue;}
  const input=form.querySelector(`[name="${key}"]`);
  if(input)answers[key]=input.type==='range'?(rangeOptions(input.dataset.rangeKind)[Number(fd.get(key))]?.value??'invalid-range'):String(fd.get(key)??'').trim();
 }
}
function showErrors(keys){
 $('form-error').textContent=keys.includes('acknowledge')?'Please confirm the screening acknowledgment before continuing.':'Please answer the highlighted questions. Financial ranges are optional; choose a listed range or leave “Not sure yet” selected.';$('form-error').hidden=false;
 $('intake-form').querySelectorAll('.invalid').forEach(e=>e.classList.remove('invalid'));
 for(const key of keys){const field=$('intake-form').querySelector(`[data-field="${key}"]`);field?.classList.add('invalid');}
 const first=$('intake-form').querySelector(`[data-field="${keys[0]}"]`);first?.scrollIntoView({behavior:'instant',block:'center'});first?.querySelector('input,select')?.focus({preventScroll:true});
}
$('intake-form').onsubmit=e=>{
 e.preventDefault();readForm();
 let errors=current===9?[]:validateStep(current,answers);
 for(const el of $('intake-form').querySelectorAll('input[type="number"],input[type="date"]'))if(!el.validity.valid&&!errors.includes(el.name))errors.push(el.name);
 if(current===9){const missing=Array.from({length:9},(_,i)=>validateStep(i,answers));const bad=missing.findIndex(v=>v.length);if(bad>=0){current=bad;editing=true;renderStep();showErrors(missing[bad]);return;}if(!$('acknowledge').checked)errors.push('acknowledge');}
 if(errors.length){showErrors(errors);return;}
 if(current===9){finished=true;renderResults();return;}
 if(editing){current=9;editing=false;}else current++;
 maxVisited=Math.max(maxVisited,current);renderStep();
};
$('intake-form').addEventListener('change',e=>{
 const el=e.target;if(el.matches('input[type="checkbox"]')&&['debtTypes','urgency'].includes(el.name)&&el.checked){const exclusive=['none','unsure'];for(const peer of $('intake-form').querySelectorAll(`input[name="${el.name}"]`)){if(peer!==el&&(exclusive.includes(el.value)||exclusive.includes(peer.value)))peer.checked=false;}}
 el.closest('[data-field]')?.classList.remove('invalid');
});
$('intake-form').addEventListener('input',e=>{
 const el=e.target;if(!el.matches('input[type="range"]'))return;
 const selected=rangeOptions(el.dataset.rangeKind)[Number(el.value)];
 $(`value-${el.name}`).textContent=selected.label;el.setAttribute('aria-valuetext',selected.label);
});
$('back').onclick=()=>{readForm();if(current===0){showView('landing');window.scrollTo({top:0,behavior:'instant'});}else{current--;editing=false;renderStep();}};
function editStep(i){current=i;editing=true;finished=false;showView('intake');renderStep();}
document.querySelectorAll('[data-start]').forEach(b=>b.onclick=()=>{if(finished)renderResults();else renderStep();});
$('exit-intake').onclick=()=>{readForm();showView('landing');window.scrollTo({top:0,behavior:'instant'});};
document.querySelectorAll('[data-home-anchor]').forEach(link=>link.addEventListener('click',()=>{if(view==='intake')readForm();showView('landing');}));
document.querySelectorAll('[data-clear]').forEach(b=>b.onclick=()=>$( 'clear-dialog').showModal());
document.querySelectorAll('[data-open-privacy]').forEach(b=>b.onclick=()=>$( 'privacy-dialog').showModal());
document.querySelectorAll('[data-close-dialog]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
$('open-sources').onclick=()=>$('sources-dialog').showModal();
$('source-list').innerHTML=Object.values(SOURCES).map(s=>`<li><a href="${s.url}" target="_blank" rel="noopener noreferrer">${s.label} ↗</a></li>`).join('');
$('confirm-clear').onclick=()=>{answers={};current=0;maxVisited=0;editing=false;finished=false;$('question-content').replaceChildren();$('results').replaceChildren();$('intake-form').reset();$('clear-dialog').close();showView('landing');window.scrollTo({top:0,behavior:'instant'});document.querySelector('[data-start]').focus({preventScroll:true});};
function renderResults(){
 const missing=Array.from({length:9},(_,i)=>validateStep(i,answers)).some(errors=>errors.length);
 if(missing){current=9;renderStep();return;}
 showView('results');
 $('results').innerHTML=`<div class="results-topline"><button type="button" class="text-button" id="edit-results">← Review my answers</button></div><div class="result-intro"><h1 id="result-title" tabindex="-1">Your answers</h1><div class="result-actions"><button type="button" class="button button-dark" id="download-summary">Download my answers <span aria-hidden="true">↓</span></button><button type="button" class="button button-back" id="print-summary">Print / save PDF <span aria-hidden="true">↗</span></button></div></div><div id="answer-details">${reviewHTML(false)}</div><div class="results-end"><button class="text-button" id="results-overview" type="button">← Back to overview</button><button class="text-button" id="results-clear" type="button">Clear answers & start over</button></div>`;
 $('edit-results').onclick=()=>{current=9;editing=false;renderStep();};
 $('results-overview').onclick=()=>{showView('landing');window.scrollTo({top:0,behavior:'instant'});};
 $('results-clear').onclick=()=>$('clear-dialog').showModal();
 $('download-summary').onclick=downloadSummary;$('print-summary').onclick=()=>window.print();focusHeading();
}
function summaryText(){return FIELDS.map((_,i)=>summaryFields(i).map(k=>FIELD_LABELS[k]+': '+pretty(k,answers[k])).join('\n')).filter(Boolean).join('\n\n');}
function downloadSummary(){const url=URL.createObjectURL(new Blob([summaryText()],{type:'text/plain;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='clearpath-intake-answers.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
// Clear both module memory and answer-bearing markup before a page can enter
// the browser's back/forward cache. Returning must not restore an old intake.
window.addEventListener('pagehide',()=>{answers={};current=0;maxVisited=0;editing=false;finished=false;$('question-content').replaceChildren();$('results').replaceChildren();$('intake-form').reset();for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();showView('landing');});

// Appearance is independent of intake answers and is never written to storage.
let theme=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
function setTheme(value){theme=value;document.documentElement.dataset.theme=value;document.querySelector('meta[name="theme-color"]').content=value==='dark'?'#0b1715':'#f6f5ef';document.querySelectorAll('[data-theme-value]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.themeValue===value)));}
document.querySelectorAll('[data-theme-value]').forEach(button=>button.addEventListener('click',()=>setTheme(button.dataset.themeValue)));
setTheme(theme);

function syncFloatingSurvey(){const visible=view==='landing'&&!primaryInView;$('floating-survey').hidden=!visible;document.body.classList.toggle('has-floating-survey',visible);}
const mainSurveyButton=document.querySelector('.hero-actions [data-start]');
if('IntersectionObserver' in window){const surveyObserver=new IntersectionObserver(entries=>{primaryInView=entries[0].isIntersecting&&entries[0].intersectionRatio>=0.5;syncFloatingSurvey();},{threshold:[0,0.5,1]});surveyObserver.observe(mainSurveyButton);}else{primaryInView=false;syncFloatingSurvey();}
