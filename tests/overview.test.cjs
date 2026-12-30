const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname,'../dist',name+'.js'),'utf8');
const src = read('app');
const make = new Function('document', read('ledger')+'\n'+src.slice(0,src.indexOf('function loadPayments'))+
  src.slice(src.indexOf('function recentPayment'),src.indexOf('async function downloadRecent'))+
  '\nreturn events=>{state=billing.replay(events);return overview().replace(/\\s+/g," ")}');
const fr = make({querySelector:()=>({value:'fr'})});
const en = make({querySelector:()=>({value:'en'})});
const payment = (amount,target='all',date=1)=>({network:'mtn',date,amount,target,feeBps:350});
const start=fr([]);
for(const label of ['Bonjour, Grâce Mabiala','0000 00 0001','70 000 FCFA','15 867 FCFA','85 867 FCFA','Aucun versement','Payer ma facture'])assert.ok(start.includes(label),label);
const paid=fr([payment(5000)]);
for(const label of ['65 000 FCFA','80 867 FCFA','6 %','Reçu PDF','5 000 FCFA'])assert.ok(paid.includes(label),label);
assert.doesNotMatch(paid,/Frais|5 175 FCFA/);
const many=fr([payment(5000),payment(1000,'arrears',2),payment(500),payment(5000,'20260200000001',4)]);
assert.equal(many.match(/data-action="pdf"/g).length,3);
assert.match(many,/Voir toutes les transactions \(4\)/);
assert.match(many,/10 867 FCFA/);
const complete=fr([payment(85867)]);
assert.match(complete,/100 %/);
assert.doesNotMatch(complete,/data-action="pay"/);
assert.match(en([payment(70000,'arrears')]),/15,867 FCFA/);
console.log('OK — récapitulatif, paiements partiels, historique, solde nul, français et anglais');
