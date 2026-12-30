// The surcharge is rounded once per payment, separately from the invoice allocation.
const billing = (() => {
  const feeBps = 350;
  const invoices = [
    { id:'20250800000001', name:'Juil. – août 2025', amount:7867 },
    { id:'20251000000002', name:'Sept. – oct. 2025', amount:15867 },
    { id:'20251200000003', name:'Nov. – déc. 2025', amount:46266 },
    { id:'20260200000001', name:'Janv. – févr. 2026', amount:15867 }
  ];
  // Historical demo payments predate the opening balance and are never replayed.
  const archive = [
    ['202506','Mai – juin 2025','May – Jun 2025',14750,'2025-07-08T09:15','mtn'],
    ['202504','Mars – avr. 2025','Mar – Apr 2025',13200,'2025-05-12T14:28','airtel'],
    ['202502','Janv. – févr. 2025','Jan – Feb 2025',16425,'2025-03-06T11:20','mtn'],
    ['202412','Nov. – déc. 2024','Nov – Dec 2024',15100,'2025-01-09T10:10','mtn'],
    ['202410','Sept. – oct. 2024','Sep – Oct 2024',12450,'2024-11-07T16:04','airtel'],
    ['202408','Juil. – août 2024','Jul – Aug 2024',12700,'2024-09-10T08:36','mtn'],
    ['202406','Mai – juin 2024','May – Jun 2024',14340,'2024-07-05T12:30','airtel'],
    ['202404','Mars – avr. 2024','Mar – Apr 2024',11800,'2024-05-08T13:18','mtn'],
    ['202402','Janv. – févr. 2024','Jan – Feb 2024',15280,'2024-03-07T10:05','airtel'],
    ['202312','Nov. – déc. 2023','Nov – Dec 2023',13600,'2024-01-10T15:12','mtn'],
    ['202310','Sept. – oct. 2023','Sep – Oct 2023',12950,'2023-11-09T08:25','mtn'],
    ['202308','Juil. – août 2023','Jul – Aug 2023',14100,'2023-09-04T12:50','airtel']
  ].map(([code,name,en,amount,paidAt,network]) => {
    const id = code+'00000001';
    const fee = Math.round(amount * feeBps / 10000);
    return {date:Date.parse(paidAt+':00+01:00'),network,amount,fee,total:amount+fee,
      number:Number(code),target:id,parts:[{id,name,en,payment:amount,due:0}],
      before:{period:amount,arrears:0,due:amount},balance:{period:0,arrears:0,due:0}};
  });
  const current = invoices.at(-1).id;
  const sum = (items, prop) => items.reduce((n, item) => n + item[prop], 0);
  const initial = sum(invoices, 'amount');
  const initialState = () => invoices.map(bill => ({...bill, due:bill.amount}));
  function balances(bills) {
    const due = sum(bills, 'due');
    const period = bills.find(b => b.id === current).due;
    return { due, period, arrears:due - period, paid:initial - due };
  }
  function matches(bill, target) {
    return target === 'all' || bill.id === target || (target === 'arrears' && bill.id !== current);
  }
  function limit(bills, target) {
    return sum(bills.filter(bill => matches(bill, target)), 'due');
  }
  function apply(bills, target, amount, rate = feeBps) {
    if (!Number.isSafeInteger(amount) || amount <= 0 || amount > limit(bills, target)) return null;
    if (!Number.isInteger(rate) || rate < 0 || rate > 10000) return null;
    const fee = Math.round(amount * rate / 10000);
    let left = amount;
    const parts = [];
    const after = bills.map(bill => {
      if (!left || !bill.due || !matches(bill, target)) return bill;
      const payment = Math.min(left, bill.due);
      left -= payment;
      const due = bill.due - payment;
      parts.push({id:bill.id, name:bill.name, payment, due});
      return {...bill, due};
    });
    return {bills:after, parts, balance:balances(after), amount, feeBps:rate, fee, total:amount+fee};
  }
  // Rebuild from accepted payments, so truncating the list on screen never loses a payment.
  function replay(events) {
    let bills = initialState();
    const receipts = [];
    if (!Array.isArray(events)) throw Error('Historique illisible');
    for (const event of events) {
      if (!event || !['mtn','airtel'].includes(event.network) ||
          !Number.isSafeInteger(event.date) || event.date < 1 || event.date >= 8640000000000000)
        throw Error('Versement illisible');
      // Receipts saved before the surcharge was introduced had no fee.
      const result = apply(bills, event.target, event.amount, event.feeBps ?? 0);
      if (!result) throw Error('Versement incohérent');
      const before = balances(bills);
      bills = result.bills;
      receipts.push({...event, feeBps:result.feeBps, fee:result.fee, total:result.total,
        before, parts:result.parts, balance:result.balance, number:receipts.length+1});
    }
    return {bills, receipts:receipts.reverse(), balance:balances(bills)};
  }
  return {archive, initial, current, limit, apply, replay, feeBps};
})();
