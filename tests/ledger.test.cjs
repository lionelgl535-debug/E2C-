const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const src = fs.readFileSync(path.join(__dirname,'../dist/ledger.js'), 'utf8');
const ledger = new Function(src + '\nreturn billing;')();
const events = [];
const step = (target, amount) => {
  events.push({date:Date.now(), network:'airtel', target, amount});
  const state = ledger.replay(JSON.parse(JSON.stringify(events)));
  assert.equal(state.balance.due + state.balance.paid, 85867);
  assert.equal(state.balance.period + state.balance.arrears, state.balance.due);
  assert.equal(state.receipts[0].parts.reduce((t,p) => t + p.payment, 0), amount);
  return state;
};
const base = ledger.replay([]);
assert.equal(base.balance.arrears, 70000);
assert.equal(base.balance.period, 15867);
assert.equal(base.balance.due,85867);
const clearArrears = ledger.apply(base.bills,'arrears',70000);
assert.equal(clearArrears.balance.arrears,0);
assert.equal(clearArrears.balance.due,15867);
assert.equal(clearArrears.total,72450);
const partial = ledger.apply(base.bills,ledger.current,5000);
assert.equal(ledger.limit(partial.bills,ledger.current),10867);
assert.equal(partial.balance.arrears,base.balance.arrears);
assert.equal(ledger.apply(partial.bills,ledger.current,10868),null);
const settled = ledger.apply(partial.bills,ledger.current,10867);
assert.equal(settled.balance.period,0);
assert.equal(settled.balance.due,base.balance.arrears);
assert.equal(ledger.apply(settled.bills,ledger.current,1),null);
for (const amount of [-1,0,NaN,Infinity,0.5,'150',85868]) {
  assert.equal(ledger.apply(base.bills,'all', amount), null);
}
assert.equal(ledger.apply(base.bills,'arrears',70001),null);
assert.equal(ledger.apply(base.bills,'unknown',1),null);
assert.equal(step('all',5000).bills[0].due,2867);
const second = step('all',5000);
assert.deepEqual(second.bills.map(b=>b.due),[0,13734,46266,15867]);
assert.equal(second.balance.due,75867);
assert.equal(second.receipts[1].balance.due,80867);
assert.equal(ledger.apply(second.bills,second.bills[0].id,1),null);
assert.equal(ledger.apply(second.bills,second.bills[1].id,13735),null);
assert.equal(step(second.bills[1].id,13734).balance.arrears,46266);
assert.equal(step(ledger.current,1000).balance.arrears,46266);
assert.equal(step('arrears',46266).balance.period,14867);
for(let i=0;i<25;i++) step('all',1);
const finished=step('all',14842);
assert.equal(finished.balance.due,0);
assert.equal(ledger.apply(finished.bills,'all',1),null);
assert.equal(ledger.replay(events).receipts.length,31);
assert.throws(()=>ledger.replay([...events,events[0]]));
// A single surcharge per transfer. Historical payments without a rate stay fee-free.
for (const [amount,fee] of [[1,0],[14,0],[15,1],[100,4],[5000,175],[10000,350],[15867,555],[85867,3005]]) {
  const quote=ledger.apply(base.bills,'all',amount);
  assert.equal(quote.fee,fee);
  assert.equal(quote.total,amount+fee);
  assert.equal(quote.balance.due,ledger.initial-amount);
}
const mixed = ledger.replay([
  {date:1,network:'mtn',target:'all',amount:5000},
  {date:2,network:'airtel',target:ledger.current,amount:10000,feeBps:ledger.feeBps}
]);
assert.equal(mixed.receipts[1].fee,0);
assert.equal(mixed.receipts[0].total,10350);
assert.equal(mixed.balance.period,5867);
assert.equal(mixed.balance.arrears,65000);
assert.equal(mixed.balance.paid,15000);
assert.equal(mixed.balance.due,70867);
// A historical receipt must keep both balances even after another payment.
for (const [target, arrears, period] of [['all',0,14468],[ledger.current,3601,10867]]) {
  const result = ledger.replay([
    {date:1,network:'mtn',target:'all',amount:66399},
    {date:2,network:'airtel',target,amount:5000,feeBps:350},
    {date:3,network:'mtn',target:'all',amount:1000,feeBps:350}
  ]);
  const r = result.receipts[1];
  assert.deepEqual(r.before, {due:19468,period:15867,arrears:3601,paid:66399});
  assert.deepEqual(r.balance, {due:14468,period,arrears,paid:71399});
  assert.equal(r.total,5175);
  assert.deepEqual(result.receipts[0].before,r.balance);
  assert.deepEqual(result.receipts[2].balance,r.before);
}
console.log('OK — frais, arrondi, anciens reçus, versements partiels, ciblés, groupés, plafonds, historique et solde nul');
