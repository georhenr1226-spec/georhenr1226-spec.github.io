import test from 'node:test';
import assert from 'node:assert/strict';
import {screen,validateStep,budget,amount} from './screening.js';
import {DEBT_RANGES,debtRange} from './screening.js';
import {PERSONAL_MONTHLY_RANGES,BUSINESS_MONTHLY_RANGES,budgetRange,budgetLabel} from './screening.js';
import {initialRecommendation} from './screening.js';
const personal={profile:'individual',nexus:'yes',state:'Colorado',moved:'no',goal:'relief',debtNature:'consumer',debtTypes:['credit'],secured:'0',unsecured:'50000',regular:'yes',household:'1',income:'3000',expenses:'3300',property:'none',arrears:'no',assets:'no',urgency:['none'],farm:'no',foreign:'no',transfers:'no',prior:'no',dismissed:'no',counseling:'no'};
test('all expected questions validate for a complete personal intake',()=>{for(let i=0;i<9;i++)assert.deepEqual(validateStep(i,personal),[]);assert.equal(screen(personal).incomplete,false);});
test('personal liquidation discussion does not declare eligibility or run means test',()=>{const r=screen(personal);assert.match(r.focus,/means-test/);assert.equal(r.cash,-300);assert.equal(r.cards.find(c=>c.id==='7').status,'Potential route to explore');});
test('income and arrears prioritize a comparison without promising asset protection',()=>{const r=screen({...personal,goal:'protect',arrears:'yes',expenses:'2500'});assert.equal(r.cards[0].id,'13');assert.match(r.why,/do not establish/);});
test('corporate debtors cannot be routed to chapter 13',()=>{const r=screen({...personal,profile:'llc',goal:'continue',guarantee:'yes',singleProperty:'no'});assert.equal(r.cards[0].id,'11');assert.match(r.cards.find(c=>c.id==='13').status,/Not available/);assert.ok(r.questions.some(q=>q.includes('guarantees')));});
test('sole proprietors retain individual chapter options',()=>{const r=screen({...personal,profile:'sole',goal:'continue',guarantee:'yes',singleProperty:'no'});assert.ok(r.cards.some(c=>c.id==='13'&&c.status!=='Not available to this entity'));});
test('specialist nexus and foreign cases suppress ordinary fit labels',()=>{const r=screen({...personal,nexus:'no',foreign:'yes'});assert.equal(r.cards[0].id,'special');assert.ok(r.cards.filter(c=>c.id!=='special').every(c=>c.status==='Subject to specialist review'));});
test('farm or fishing operations require specialized review without automatic qualification',()=>{const r=screen({...personal,farm:'farmer'});assert.equal(r.cards[0].id,'12');assert.match(r.cards[0].reason,/need verification/);});
test('urgent actions, prior cases and transfers are carried into the handoff',()=>{const r=screen({...personal,urgency:['foreclosure'],deadline:'2026-11-30',prior:'recent',dismissed:'yes',transfers:'yes'});assert.equal(r.flags.length,2);assert.equal(r.urgent,true);assert.ok(r.flags[0].text.includes('2026-11-30'));assert.ok(r.questions.some(q=>q.includes('asset transfers')));});
test('unknown budgets are never treated as zero and invalid amounts are rejected',()=>{assert.equal(budget({...personal,income:''}),null);assert.equal(amount(''),null);assert.equal(amount('-1'),null);assert.ok(validateStep(3,{...personal,secured:'-1'}).includes('secured'));assert.ok(validateStep(4,{...personal,income:'NaN'}).includes('income'));});
test('incomplete or uncertain inputs do not receive a confident filing choice',()=>{assert.equal(screen({}).incomplete,true);const r=screen({...personal,regular:'unsure',income:'',expenses:''});assert.equal(r.focus,'An attorney-led comparison');});
test('SARE concerns flag the Subchapter V restriction',()=>{const r=screen({...personal,profile:'llc',goal:'continue',guarantee:'no',singleProperty:'yes'});assert.ok(r.questions.some(q=>q.includes('cannot elect Subchapter V')));});

test('every debt slider range validates without becoming an exact dollar amount',()=>{
 for(const range of DEBT_RANGES){
  const a={...personal,secured:range.value,unsecured:range.value};
  assert.deepEqual(validateStep(3,a),[]);
  assert.equal(screen(a).incomplete,false);
  assert.equal(amount(range.value),null);
  assert.equal(debtRange(range.value).label,range.label);
 }
 assert.equal(debtRange('under-1k').label,'Less than $1,000');
 assert.equal(debtRange('over-1m').label,'Over $1 million');
 assert.ok(validateStep(3,{...personal,secured:'invented-range'}).includes('secured'));
});

test('open-ended debt ranges keep complex individual options available without assuming a ceiling',()=>{
 const high=screen({...personal,secured:'over-1m',unsecured:''});
 assert.ok(high.cards.some(c=>c.id==='11'&&c.status==='Complex-case alternative'));
 const low=screen({...personal,secured:'under-1k',unsecured:'25k-50k'});
 assert.ok(!low.cards.some(c=>c.id==='11'));
 assert.equal(low.cash,-300);
 assert.equal(screen({...personal,secured:'',unsecured:''}).incomplete,false);
});

test('monthly sliders validate on personal and business paths including zero and unknown',()=>{
 for(const [profile,ranges] of [['individual',PERSONAL_MONTHLY_RANGES],['llc',BUSINESS_MONTHLY_RANGES]]){
  for(const range of ranges)assert.deepEqual(validateStep(4,{...personal,profile,income:range.value,expenses:range.value,averageIncome:range.value}),[]);
 }
 assert.ok(validateStep(4,{...personal,income:'monthly-bad'}).includes('income'));
 assert.ok(validateStep(4,{...personal,income:'monthly-over-250k'}).includes('income'));
 assert.equal(budget({...personal,income:'monthly-zero',expenses:'monthly-zero'}),0);
 assert.equal(budgetRange({...personal,income:'',expenses:'monthly-zero'}),null);
});

test('monthly ranges produce balance bounds without inventing an exact dollar amount',()=>{
 const a={...personal,income:'monthly-3k-4k',expenses:'monthly-5k-7.5k'};
 assert.deepEqual(budgetRange(a),{lower:-4500,upper:-1000});
 assert.equal(budget(a),null);
 assert.equal(budgetLabel(a),'-$4,500 to -$1,000 per month');
 assert.match(screen(a).focus,/means-test/);
 const overlap={...personal,income:'monthly-3k-4k',expenses:'monthly-3k-4k'};
 assert.deepEqual(budgetRange(overlap),{lower:-1000,upper:1000});
 assert.equal(screen(overlap).focus,'An attorney-led comparison');
 const positive={...personal,goal:'protect',income:'monthly-5k-7.5k',expenses:'monthly-2k-3k'};
 assert.equal(screen(positive).focus,'Compare Chapter 13 with Chapter 7');
});

test('open-ended monthly amounts and unknown budgets remain honest',()=>{
 const a={...personal,income:'monthly-over-25k',expenses:'monthly-over-25k'};
 assert.deepEqual(budgetRange(a),{lower:-Infinity,upper:Infinity});
 assert.match(budgetLabel(a),/exact amounts needed/);
 assert.equal(screen(a).focus,'An attorney-led comparison');
 assert.equal(budgetLabel({...a,income:''}),'Not enough information');
 assert.equal(budgetLabel({...a,expenses:'monthly-zero'}),'$25,000 or more per month');
});

test('initial recommendations explain the discussion priority and require attorney review',()=>{
 const r=initialRecommendation({...personal,income:'monthly-1k-2k',expenses:'monthly-3k-4k'});
 assert.equal(r.title,'A Chapter 7 means-test discussion');
 assert.equal(r.reasons.length,3);
 assert.ok(r.reasons.some(reason=>reason.includes('no money')));
 assert.match(r.notice,/Attorney review is required/);
 assert.match(r.notice,/not a legal eligibility decision/);
 const business=initialRecommendation({...personal,profile:'llc',goal:'continue',guarantee:'yes',singleProperty:'no'});
 assert.equal(business.title,'A Chapter 11 discussion');
 assert.ok(business.reasons.some(reason=>reason.includes('separate business entity')));
});

test('recommendation reasons retain urgent and prior-case cautions',()=>{
 const r=initialRecommendation({...personal,urgency:['foreclosure'],prior:'recent'});
 assert.equal(r.reasons.length,3);
 assert.ok(r.reasons.some(reason=>reason.includes('does not file a case')));
 assert.ok(r.reasons.some(reason=>reason.includes('Prior cases')));
});

test('uncertain and specialized cases do not invent a preferred chapter',()=>{
 assert.equal(initialRecommendation({...personal,income:'',expenses:''}).title,'An attorney-led comparison');
 assert.equal(initialRecommendation({...personal,nexus:'no'}).title,'Specialist bankruptcy counsel');
 assert.match(initialRecommendation({}).title,/Complete the intake/);
});
