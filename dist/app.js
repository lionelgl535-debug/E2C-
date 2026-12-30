'use strict';

const $ = selector => document.querySelector(selector);
const stage = $('#stage');
const modal = $('dialog');
const example = '0000 00 0001';
const customer = { surname:'MABIALA', firstName:'Grâce' };
const customerName = customer.surname + ' ' + customer.firstName;
const demoPhone = '06 000 00 00';
// Separate the 70,000 FCFA scenario from previously saved demo payments.
const key = 'e2c.demo.versements.v4';
const networks = { mtn:'MTN MoMo', airtel:'Airtel Money' };
const englishDates = ['Jul – Aug 2025','Sep – Oct 2025','Nov – Dec 2025','Jan – Feb 2026'];
const t = (fr, en) => $('#lang').value === 'en' ? en : fr;
const money = n => n.toLocaleString(t('fr-FR','en-GB')).replaceAll(' ',' ') + ' FCFA';
const period = bill => t(bill.name, bill.en || englishDates[state.bills.findIndex(b => b.id === bill.id)]);
const date = time => new Intl.DateTimeFormat(t('fr-FR','en-GB'), {
  dateStyle:'medium', timeStyle:'short', timeZone:'Africa/Brazzaville'
}).format(time);
const icon = name => '<svg aria-hidden="true"><use href="#' + name + '"/></svg>';
const action = (id, label, style='link', value='') => `<button type="button" class="${style}" data-action="${id}" data-value="${value}">${label}</button>`;
const next = label => `<button class="primary" type="submit">${label || t('Continuer','Continue')}${icon('arrow')}</button>`;
const row = (name, value) => `<div class="row"><span>${name}</span><strong>${value}</strong></div>`;
const error = '<p class="error" id="error" role="alert"></p>';
let events = [], state = billing.replay([]), saved = true, unreadable = false;
let step = 1, target = 'all', amount = '', network = '';

function loadPayments() {
  if (!saved) return;
  let data;
  try { data = localStorage.getItem(key); }
  catch { saved = false; return; }
  try {
    const list = JSON.parse(data || '[]');
    state = billing.replay(list);
    events = list;
    unreadable = false;
  } catch { unreadable = true; }
}
function savePayments(list) {
  state = billing.replay(list);
  events = list;
  unreadable = false;
  try { localStorage.setItem(key, JSON.stringify(list)); saved = true; }
  catch { saved = false; }
}
function show(title, content) {
  $('#dialog-title').textContent = title;
  $('#dialog-body').innerHTML = content;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  $('.dialog-head button').focus({preventScroll:true});
}
function connectionForm() {
  return `<h1 tabindex="-1">${t('Payez votre facture.', 'Pay your bill.')}</h1>
    <form id="lookup">
      <label for="connection">${t('N° branchement','Connection number')}</label>
      <input id="connection" type="text" inputmode="numeric" autocomplete="off" aria-describedby="hint error"
        placeholder="${t('Saisissez votre numéro de branchement','Enter your connection number')}">
      <p id="hint">${t('Ce numéro figure sur votre facture E²C. Conservez les zéros au début.', 'Find this number on your E²C bill. Keep any leading zeros.')}</p>
      ${error}
      <div class="links">${action('recover',t('N° branchement oublié ?', 'Forgot your connection number?'))}
        ${action('sample',t('Utiliser un exemple','Use an example'))}</div>
      ${next()}
    </form>`;
}
function allReceipts() {
  return state.receipts.concat(billing.archive.map(item => item.receipt));
}
function invoiceHistory() {
  const bills = state.bills.slice().reverse().concat(billing.archive.map(item => item.bill)).slice(0,12);
  const byBill = new Map(bills.map(bill => [bill.id, []]));
  allReceipts().forEach((receipt,index) => {
    for (const part of receipt.parts) byBill.get(part.id)?.push({receipt,index,part});
  });
  return bills.map(bill => ({bill,payments:byBill.get(bill.id)}));
}
function invoiceRow({bill,payments}) {
  const label = period(bill);
  const format = new Intl.DateTimeFormat(t('fr-FR','en-GB'), {
    dateStyle:'medium',timeZone:'Africa/Brazzaville'
  });
  const line = ({receipt,index,part}) => {
    const day = format.format(receipt.date);
    const caption = part.due ? money(part.payment)+t(' le ',' on ')+day : t('Payée le ','Paid on ')+day;
    return `<div class="invoice-line">
      <small class="${part.due?'installment':'paid-date'}">${caption}</small>
      <button type="button" class="link" data-action="pdf" data-index="${index}"
        aria-label="${t('Reçu PDF','PDF receipt')} · ${label} · ${day} · ${money(part.payment)}">
        ${icon('document')}${t('Reçu PDF','PDF receipt')}</button>
    </div>`;
  };
  return `<li>
    <div class="invoice-line"><strong>${label}</strong><strong>${money(bill.amount)}</strong></div>
    ${!payments.length ? '<small class="unpaid">'+t('Non payée','Unpaid')+'</small>' : line(payments[0])}
    ${payments.length && bill.due ? '<small class="unpaid">'+t('Reste à payer ','Remaining ')+money(bill.due)+'</small>' : ''}
    ${payments.length>1 ? `<details><summary>${t('Versements précédents','Previous payments')} (${payments.length-1})</summary>
      ${payments.slice(1).map(line).join('')}</details>` : ''}
  </li>`;
}
function overview() {
  const {balance,bills} = state;
  const {paid, due, arrears, period:current} = balance;
  const ratio = paid / billing.initial;
  const percent = due ? Math.min(99,Math.round(ratio*100)) : 100;
  const fullName = customer.firstName+' '+customer.surname[0]+customer.surname.slice(1).toLowerCase();
  const history = invoiceHistory();
  const settled = history.filter(item=>!item.bill.due).length;
  const progressLabel = t('Progression du paiement','Payment progress');
  return `<header class="welcome">
    <span>${t('Mon espace E²C','My E²C account')}</span>
    <h1 tabindex="-1">${t('Bonjour, ','Hello, ')}${fullName}</h1>
    <p>${t('N° branchement','Connection no.')} <strong>${example}</strong></p>
  </header>
  <div class="overview-columns">
    <section class="bill-summary">
      <h2>${t('Mes factures','My bills')}</h2>
      <div class="account-card">
        <div class="supply">
          <div class="supply-icon">${icon('energy')}</div>
          <div><h3>${t('Électricité','Electricity')}</h3>
            <small>${t('Basse tension','Low voltage')} · ${period(bills.at(-1))}</small></div>
        </div>
        <div class="between payment-progress"><span>${progressLabel}</span><strong>${percent} %</strong></div>
        <progress aria-label="${progressLabel}" value="${paid}" max="${billing.initial}"></progress>
        ${row(t('Facture en cours','Current bill'),money(current))}
        ${row(t('Dettes antérieures','Arrears'),money(arrears))}
        <div class="row remaining"><span>${t('Solde à payer','Balance due')}</span><strong>${money(due)}</strong></div>
      </div>
      ${action('bills',t('Voir le détail des factures','View bill details'))}
      ${due ? action('pay',t('Payer ma facture','Pay my bill'),'primary')
        : '<div class="settled">'+icon('check')+t('Toutes vos factures sont soldées.','All your bills are paid.')+'</div>'}
    </section>
    <section class="transactions">
      <h2>${t('Mes transactions','My transactions')}</h2>
      <div class="invoice-heading">
        <h3 id="recent-title">${t('12 dernières factures','Last 12 bills')}</h3>
        <span>${settled} ${t('soldées','paid')}</span>
      </div>
      <ul class="recent" tabindex="0" aria-labelledby="recent-title">${history.map(invoiceRow).join('')}</ul>
      ${action('history',t('Voir tous les versements','View all payments')+' ('+allReceipts().length+')')}
      <p id="pdf-error" class="error" role="alert"></p>
      ${!saved?'<p class="error">'+t('Les versements seront perdus à la fermeture de cette page.','Payments will be lost when this page closes.')+'</p>':''}
    </section>
  </div>`;
}
async function downloadRecent(button) {
  const entry = allReceipts()[Number(button.dataset.index)];
  if (!entry || button.disabled) return;
  const errorBox = $('#pdf-error');
  errorBox.textContent = '';
  button.disabled = true;
  try {
    const record = receiptRecord(entry);
    const url = await createReceiptURL(record);
    if (button.isConnected) {
      const link = document.createElement('a');
      link.href = url;
      link.download = record.id+'.pdf';
      document.body.append(link);
      link.click();
      link.remove();
    }
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  } catch {
    errorBox.textContent = t('PDF indisponible. Réessayez depuis « Mes versements ».','PDF unavailable. Try again from My payments.');
  } finally { button.disabled = false; }
}

function balanceForm() {
  const {due, period:current, arrears} = state.balance;
  const option = (id, name, value) => `<option value="${id}" ${target===id?'selected':''}>${name} · ${money(value)}</option>`;
  return `<div class="between subline"><span>${t('N° branchement', 'Connection no.')} ${example}</span>${action('continue',t('Mon espace', 'My account'))}</div>
    <div class="customer"><strong>${customerName}</strong><span>${t('Client fictif','Demo customer')}</span></div>
    <h1 class="balance-title" tabindex="-1"><span>${t('Solde à payer','Balance due')}</span>${money(due)}</h1>
    <div class="balances">${row(t('Facture en cours','Current bill'),money(current))}
      ${row(t('Dettes antérieures','Outstanding arrears'),money(arrears))}
      ${action('bills',t('Voir mes factures et dettes','View bills and arrears'))}</div>
    ${!due ? `<p>${t('Toutes vos factures sont soldées.', 'All your bills are paid.')}</p>
      ${action('history',t('Voir mes versements','My payments'),'primary')}${action('clear',t('Réinitialiser la démo','Reset demo'))}` :
    `<form id="amount">
      <label for="target">${t('Que souhaitez-vous régler ?', 'What would you like to pay?')}</label>
      <select id="target">
        ${option('all',t('Toutes les factures','All bills'),due)}
        ${current ? option(billing.current,t('Facture en cours','Current bill'),current)
          : '<option disabled>'+t('Facture en cours · Soldée','Current bill · Paid')+'</option>'}
        ${arrears ? option('arrears',t('Dettes antérieures','Arrears'),arrears) : ''}
        ${arrears ? `<optgroup label="${t('Une facture antérieure', 'Individual past bill')}">
          ${state.bills.filter(b=>b.due && b.id!==billing.current).reverse().map(b=>option(b.id,period(b),b.due)).join('')}
        </optgroup>` : ''}
      </select>
      <div class="between"><label for="cash">${t('Montant à verser', 'Payment amount')}</label>
        ${action('full',t('Tout régler','Pay in full'))}</div>
      <div class="cash"><input id="cash" type="text" inputmode="numeric" autocomplete="off" placeholder="${t('Montant libre','Enter an amount')}" aria-describedby="error preview"><span>FCFA</span></div>
      <div id="presets"></div>${error}
      <div id="preview" aria-live="polite"></div>
      ${next()}
    </form>`}
    ${!saved?'<p class="error">'+t('Les versements seront perdus à la fermeture de cette page.','Payments will be lost when this page closes.')+'</p>':''}`;
}
function plan() {
  const raw = amount.replace(/\s/g,'');
  return /^\d+$/.test(raw) && billing.apply(state.bills, target, Number(raw));
}
function preview(force=false) {
  const result = plan();
  const invalid = !result && (force || amount.trim().length > 0);
  const max = billing.limit(state.bills, target);
  $('#cash').setAttribute('aria-invalid', String(invalid));
  $('#error').textContent = invalid ? t('Saisissez un montant entier entre 1 et ', 'Enter a whole amount between 1 and ')+money(max)+'.' : '';
  $('#preview').innerHTML = result ?
    (target===billing.current ? row(t('Reste sur la facture en cours','Current bill remaining'),money(result.balance.period)) : '') +
    row(t('Solde total après ce versement','Total balance after payment'),money(result.balance.due)) :
    (invalid ? '' : t('Vous pouvez verser une partie ou la totalité du montant.', 'You can pay part or all of the amount.'));
}
function refreshAmount() {
  const max = billing.limit(state.bills, target);
  $('#cash').value = amount;
  $('#presets').innerHTML = [1000,5000,10000].filter(n=>n<max).map(n=>action('preset',money(n),'chip',n)).join('');
  preview();
}
function allocation(parts) {
  return parts.map(b=>row(period(b),money(b.payment))).join('');
}
function confirmation() {
  const result = plan();
  const operators = Object.entries(networks).map(([code,name]) =>
    `<label class="operator"><img src="assets/${code}.png" alt="">${name}<input type="radio" name="network" value="${code}" ${network===code?'checked':''} required></label>`).join('');
  return `<div class="between subline"><span>${t('Total à payer','Total to pay')}</span>${action('modify',t('Modifier','Edit'))}</div>
    <h1 tabindex="-1">${money(result.total)}</h1>
    <div class="charges">
      ${row(t('Montant versé sur les factures','Applied to bills'),money(result.amount))}
      ${row(t('Frais','Fees'),money(result.fee))}
    </div>
    <div class="balances">${row(t('N° branchement','Connection number'),example)}${allocation(result.parts)}
      <div class="total">${row(t('Solde après paiement','New balance'),money(result.balance.due))}</div>
    </div>
    <form id="confirm">
      <div class="between wallet-label">
        <label for="wallet-phone">${t('Numéro Mobile Money','Mobile Money number')}</label>
        <span>${t('Facultatif en démo','Optional in demo')}</span>
      </div>
      <div class="phone-box">
        <span id="wallet-code">+242</span>
        <input id="wallet-phone" type="tel" inputmode="tel" autocomplete="off"
          placeholder="0X XXX XX XX" aria-describedby="wallet-code wallet-error wallet-note">
      </div>
      <p id="wallet-error" class="error" role="alert"></p>
      <p id="wallet-note">${t('Utilisez un numéro fictif. Il ne sera ni envoyé ni enregistré.', 'Use a test number. It will not be sent or stored.')}</p>
      <fieldset>
        <legend>${t('Moyen de paiement','Payment method')}</legend>
        <div class="operators">${operators}</div>
        <p id="network-status" role="status"></p>
      </fieldset>
      ${next(t('Simuler le versement','Simulate payment'))}
    </form>`;
}
// This session uses only the built-in fictional subscriber.
let signedIn = false;
function accountNav() {
  const nav = $('nav');
  nav.setAttribute('aria-label',t('Espace client','Customer area'));
  const buttons = signedIn
    ? [['history',t('Mes versements','My payments')],['account',t('Mon compte','My account')]]
    : [['login',t('Me connecter','Sign in')],['signup',t('M’inscrire','Sign up')]];
  nav.innerHTML = buttons.map(([id,label])=>action(id,label,'account-button'))
    .join('<span aria-hidden="true"></span>');
}
function accountDialog(mode) {
  const signup = mode==='signup';
  const title = signedIn ? t('Mon compte','My account') :
    signup ? t('M’inscrire','Sign up') : t('Me connecter','Sign in');
  const message = signedIn
    ? t('Vous utilisez le compte de démonstration.','You are using the demo account.')
    : signup
      ? t('Essayez l’inscription avec ce branchement fictif. Aucun compte réel ne sera créé.','Try signing up with this sample connection. No real account will be created.')
      : t('Utilisez le compte de démonstration pour consulter votre solde et vos reçus.','Use the demo account to view your balance and receipts.');
  const primary = signedIn ? action('continue',t('Voir mon solde','View my balance'),'primary')
    : action('start-demo',signup ? t('Simuler mon inscription','Simulate sign-up') : t('Me connecter en démo','Sign in to demo'),'primary');
  show(title, `<p>${message}</p>
    ${row(t('Client fictif','Demo customer'),customerName)}
    ${row(t('N° branchement','Connection number'),example)}
    ${primary}
    <div class="account-links">${action('history',t('Mes versements','My payments'))}
      ${action('faq',t('Assistance','Support'))}</div>
    ${signedIn ? action('logout',t('Me déconnecter','Sign out')) : ''}`);
}
function render(to, focus=true) {
  modal.close();
  releaseReceipt();
  if (to !== 4) selectedReceipt = null;
  const connection = $('#connection')?.value || '';
  const walletPhone = $('#wallet-phone')?.value || '';
  if (step === 3 && to !== 3) network = '';
  step = to;
  document.documentElement.lang = $('#lang').value;
  document.title = t('E²C · Démo','E²C · Demo');
  $('#slogan').innerHTML = t('Votre<br>énergie<br><em>à portée<br>de main !</em>', 'Power<br>at your<br><em>fingertips!</em>');
  accountNav();
  $('#help').textContent = t('Aide','Help');
  $('#category').textContent = t('Paiement en ligne · Démo','Online payment · Demo');
  $('.privacy span').textContent = t('Démonstration · Aucun débit réel','Demo · No real charges');
  $('.dialog-head button').setAttribute('aria-label',t('Fermer','Close'));
  const summary = step === 'summary' && !unreadable;
  $('main').classList.toggle('overview',summary);
  $('#checkout').dataset.step = step;
  const labels = t(['Mon branchement','Mon solde','Paiement','Fiche'],['Connection','Balance','Payment','Receipt']);
  $('#steps').innerHTML = labels.map((label,i)=>`<li ${i+1===step?'aria-current="step"':''} class="${i+1<=step?'active':''}">
    <b>${i+1<step?icon('check'):i+1}</b><span>${label}</span></li>`).join('');
  if (step === 4) {
    const balanceStep = $('#steps li:nth-child(2) span');
    balanceStep.innerHTML = action('continue',labels[1],'step-return');
  }
  stage.innerHTML = step===1 ? connectionForm() : unreadable ?
    `<h1 tabindex="-1">${t('Historique illisible','History unavailable')}</h1>${action('clear',t('Réinitialiser la démo','Reset demo'))}` :
    summary ? overview() : step===2 ? balanceForm() : step===3 ? confirmation() : receiptSheet(selectedReceipt);
  if (step === 4 && !unreadable) prepareDownload(receiptRecord(selectedReceipt));
  if ($('#connection')) $('#connection').value = connection;
  if ($('#wallet-phone')) {
    $('#wallet-phone').value = walletPhone;
    $('#wallet-phone').dataset.prefix = walletPrefix(walletPhone);
  }
  if ($('#amount')) refreshAmount();
  if (focus) {
    $('h1').focus({preventScroll:true});
    window.scrollTo(0,0);
  }
}
function resetForm() {
  amount = network = '';
  target = 'all';
  render('summary');
}
function bills() {
  const entry = bill => {
    const paid = bill.amount - bill.due;
    const status = bill.due ? (paid ? t('Partiellement réglée','Partly paid') : t('Non réglée','Unpaid')) : t('Soldée','Paid');
    return `<div class="bill">${row(period(bill),money(bill.due))}<small>${status} · ${t('Versé','Paid')} ${money(paid)}</small></div>`;
  };
  show(t('Mes factures','My bills'),`
    ${row(t('Montant initial','Initial amount'),money(billing.initial))}
    ${row(t('Déjà versé','Already paid'),money(state.balance.paid))}
    <div class="total">${row(t('Solde à payer','Balance due'),money(state.balance.due))}</div>
    <div class="between"><h3>${t('Facture en cours','Current bill')}</h3>${action('detail',t('Détail','Details'))}</div>
    ${entry(state.bills.at(-1))}
    <h3>${t('Dettes antérieures','Arrears')}</h3>
    ${state.bills.slice(0,-1).map(entry).join('')}
    <p>${t('Pour les versements groupés, la dette la plus ancienne est réglée en premier.','Grouped payments cover the oldest debt first.')}</p>
    ${action('close',step==='summary'?t('Retour à mon espace','Back to my account'):t('Revenir au paiement','Back to payment'),'primary')}`);
}
function detail() {
  const charges = [[t('Consommation','Usage'),7362],[t('Droit à la consommation','Usage charge'),5100],
    [t('Total hors taxes','Subtotal before tax'),12462],['RAV',1000],[t('TVA','VAT'),2243],['C.A.',112],[t('Timbre électronique','Electronic stamp'),50]];
  const bill = state.bills.at(-1);
  show(t('Détail de la facture BT','Bill breakdown'),`<h3>${period(bill)}</h3>
    ${row(t('N° de facture','Bill number'),bill.id)}${row(t('Consommation totale','Total usage'),'150 kWh')}
    ${row(t('Prix unitaire','Unit price'),t('49,08 FCFA','49.08 FCFA'))}
    ${charges.map(([name,n])=>row(name,money(n))).join('')}
    ${row(t('Montant initial','Initial amount'),money(bill.amount))}
    ${row(t('Déjà versé','Already paid'),money(bill.amount-bill.due))}
    <div class="total">${row(t('Solde de la facture','Bill balance'),money(bill.due))}</div>
    ${action('bills',t('Mes factures','My bills'))}`);
}
function receiptRecord(r) {
  return {
    id:'E2C-' + r.date.toString(36).toUpperCase() + '-' + String(r.number).padStart(6,'0'),
    date:new Intl.DateTimeFormat('fr-FR', {timeZone:'Africa/Brazzaville',dateStyle:'short',timeStyle:'medium'}).format(r.date),
    billLabel:r.parts.length===1 ? period(r.parts[0]) : r.parts.length+t(' factures',' bills'),
    connection:example, customer:customerName, operator:networks[r.network],
    amount:money(r.amount), before:money(r.before.due),
    previousCurrent:money(r.before.period), previousArrears:money(r.before.arrears),
    paidCurrent:money(r.before.period - r.balance.period),
    paidArrears:money(r.before.arrears - r.balance.arrears),
    fee:money(r.fee), feeLabel:t('Frais','Fees'), total:money(r.total),
    current:money(r.balance.period), arrears:money(r.balance.arrears), due:money(r.balance.due)
  };
}
let receiptURL = '', selectedReceipt = null;
function releaseReceipt() {
  if (receiptURL) URL.revokeObjectURL(receiptURL);
  receiptURL = '';
}
function receipt(r) {
  if (!r) return;
  selectedReceipt = r;
  amount = network = '';
  target = 'all';
  render(4);
}
function receiptSheet(r) {
  const record = receiptRecord(r);
  return `<article class="receipt-sheet">
    <div class="paid-icon" aria-hidden="true">${icon('check')}</div>
    <h1 tabindex="-1">${t('Payé','Paid')}</h1>
    <a id="download-receipt" download="${record.id}.pdf" aria-disabled="true">
      ${icon('download')}${t('Télécharger le reçu','Download receipt')}
    </a>
    <p id="pdf-error" class="error" role="alert"></p>
  </article>`;
}
async function createReceiptURL(record) {
  const bytes = await receiptPDF(record, $('#lang').value === 'en');
  return URL.createObjectURL(new Blob([bytes], {type:'application/pdf'}));
}
async function prepareDownload(record) {
  const link = $('#download-receipt');
  try {
    const url = await createReceiptURL(record);
    if (!link.isConnected) { URL.revokeObjectURL(url); return; }
    receiptURL = url;
    link.href = receiptURL;
    link.removeAttribute('aria-disabled');
  } catch {
    if (!link.isConnected) return;
    link.hidden = true;
    $('#pdf-error').textContent = t('PDF indisponible. Réessayez depuis « Mes versements ».', 'PDF unavailable. Try again from My payments.');
  }
}
function historyDialog() {
  if (unreadable) return resetForm();
  const receipts = allReceipts();
  const items = receipts.map((r, i) => `<button class="item" data-action="read" data-index="${i}">
    <span>N° ${r.number} · ${networks[r.network]}<small>${date(r.date)}</small></span>
    <span class="history-total">${money(r.amount)}</span></button>`).join('');
  show(t('Mes versements','My payments'), `
    ${row(t('Versé sur les factures','Applied to bills'), money(receipts.reduce((total,r)=>total+r.amount,0)))}
    ${row(t('Solde restant','Remaining balance'), money(state.balance.due))}
    ${items}
    ${action('continue',t('Voir mon solde','View my balance'),'primary')}
    ${state.receipts.length?action('clear',t('Réinitialiser la démo','Reset demo')):''}`);
}
function recoverConnection() {
  show(t('N° branchement oublié ?', 'Forgot your connection number?'), `
    <form id="recover" autocomplete="off">
      <p class="instructions">${t('Renseignez le numéro de téléphone associé à votre branchement E²C.', 'Enter the phone number linked to your E²C connection.')}</p>
      <label for="phone">${t('Votre numéro de téléphone','Your phone number')}</label>
      <div class="phone-box"><span id="dial-code">+242</span>
        <input id="phone" type="tel" inputmode="tel" autocomplete="off" placeholder="${demoPhone}"
          aria-describedby="dial-code phone-demo phone-error">
      </div>
      <p class="error" id="phone-error" role="alert"></p>
      <button type="submit" class="primary">${t('Retrouver mon numéro','Find my number')}</button>
      <p id="phone-demo">${t('Démo', 'Demo')} · ${action('use-phone', t('Utiliser le ', 'Use ') + demoPhone)}</p>
      <p class="contact">${t('Si vous ne vous souvenez plus du numéro de téléphone, contactez E²C au ', 'If you can’t remember the phone number, call E²C on ')}<a href="tel:4242">4242</a>.</p>
    </form>`);
}
function localPhone(value) {
  return value.replace(/[\s.()-]/g, '').replace(/^(?:\+242|00242|242)/, '');
}
const networkPrefixes = {'04':'airtel', '05':'airtel', '06':'mtn'};
function walletPrefix(value) {
  const digits = localPhone(value);
  return /^\d{2,9}$/.test(digits) ? digits.slice(0,2) : '';
}
function suggestNetwork(field) {
  const prefix = walletPrefix(field.value);
  // Keep a manual correction until the prefix changes.
  if (prefix === field.dataset.prefix) return;
  field.dataset.prefix = prefix;
  network = networkPrefixes[prefix] || '';
  for (const radio of field.form.elements.network) radio.checked = radio.value === network;
  $('#network-status').textContent = network
    ? networks[network] + t(' sélectionné automatiquement.', ' selected automatically.')
    : prefix ? t('Préfixe non reconnu. Choisissez un opérateur.', 'Unknown prefix. Select a provider.') : '';
}
function formatWalletPhone(field) {
  const digits = localPhone(field.value);
  if (/^\d{9}$/.test(digits)) {
    field.value = digits.replace(/^(\d{2})(\d{3})(\d{2})(\d{2})$/, '$1 $2 $3 $4');
  }
}
modal.addEventListener('input', event => {
  if (event.target.id !== 'phone') return;
  $('#phone-error').textContent = '';
  event.target.removeAttribute('aria-invalid');
});
modal.addEventListener('close', () => {
  if ($('#phone')) $('#phone').value = '';
});
modal.addEventListener('submit', event => {
  if (event.target.id !== 'recover') return;
  event.preventDefault();
  const phone = $('#phone');
  const digits = localPhone(phone.value);
  if (digits !== localPhone(demoPhone)) {
    $('#phone-error').textContent = /^\d{9}$/.test(digits)
      ? t('La démo reconnaît uniquement le numéro fictif proposé.', 'Only the sample phone number works in this demo.')
      : t('Saisissez les 9 chiffres du numéro après +242.', 'Enter the 9 digits after +242.');
    phone.setAttribute('aria-invalid','true');
    phone.focus();
    return;
  }
  show(t('Branchement retrouvé', 'Connection found'), `
    <p>${t('Voici le numéro de branchement du compte de démonstration.', 'This is the connection number for the demo account.')}</p>
    <div class="found-number">${example}</div>
    ${action('sample',t('Utiliser ce numéro','Use this number'),'primary')}`);
});
function help() {
  const answers = [
    [t('Comment essayer le paiement ?', 'How can I try it?'),t('Cliquez sur « Utiliser un exemple », puis sur « Continuer ». Dans « Mon espace », cliquez sur « Payer ma facture ». Sélectionnez les factures, saisissez un montant, vérifiez le solde puis entrez un numéro Mobile Money fictif ou sélectionnez un opérateur.', 'Choose “Use an example”, then “Continue”. Choose “Pay my bill”. Select bills, enter an amount, check the balance, then enter a demo Mobile Money number or select a provider.')],
    [t('Puis-je payer en plusieurs fois ?', 'Can I pay in instalments?'),t('Oui, dans la démonstration. Vous pouvez cibler une facture ou répartir votre versement sur plusieurs factures, de la plus ancienne à la plus récente.', 'Yes, in this demo you can select a single bill or pay several, starting with the oldest.')],
    [t('Puis-je payer ma vraie facture ici ?', 'Can I pay a real bill here?'),t('Non. Cette démonstration ne communique ni avec E²C ni avec les opérateurs. Contactez E²C pour un règlement réel.', 'No. This demo is not connected to E²C or payment providers. Contact E²C to pay a real bill.')],
    [t('Comment retrouver mon reçu ?', 'How do I get my receipt?'),t('Dans « Mon espace E²C », cliquez sur « Reçu PDF » ou retrouvez un ancien versement dans « Voir tous les versements ».', 'In “My E²C account”, choose “PDF receipt” or find an older payment under “View all payments”.')]
  ];
  show(t('Assistance','Support'), answers.map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('')+
    '<p>E²C · <a href="tel:4242">4242</a> · <a href="mailto:contact@e2c.cg">contact@e2c.cg</a></p><a href="https://e2c.cg/" target="_blank" rel="noopener noreferrer">'+t('Site E²C','E²C website')+'</a>');
}
function formatConnection(raw) {
  return [raw.slice(0,4), raw.slice(4,6), raw.slice(6)].filter(Boolean).join(' ');
}
stage.addEventListener('input', event => {
  const field = event.target;
  if (field.id === 'cash') { amount = field.value; preview(); }
  if (field.name === 'network') {
    network = field.value;
    $('#network-status').textContent = '';
  }
  if (field.id === 'wallet-phone') {
    $('#wallet-error').textContent = '';
    field.removeAttribute('aria-invalid');
    if (field.selectionStart === field.value.length) formatWalletPhone(field);
    suggestNetwork(field);
  }
  if (field.id !== 'connection') return;
  $('#error').textContent = '';
  field.removeAttribute('aria-invalid');
  const left = field.value.slice(0, field.selectionStart).replace(/\D/g, '');
  field.value = formatConnection(field.value.replace(/\D/g, ''));
  const pos = formatConnection(left).length;
  field.setSelectionRange(pos, pos);
});
$('#lang').addEventListener('change',()=>render(step,false));
stage.addEventListener('change',event=>{
  if (event.target.id === 'wallet-phone') {
    formatWalletPhone(event.target);
    suggestNetwork(event.target);
  }
  if(event.target.id==='target') {
    target = event.target.value;
    amount = '';
    refreshAmount();
  }
});
stage.addEventListener('submit', event => {
  event.preventDefault();
  if (event.target.id === 'lookup') {
    if ($('#connection').value === example) { loadPayments(); return resetForm(); }
    $('#error').textContent = t('Pour la démonstration, cliquez sur « Utiliser un exemple ».', 'For this demo, choose “Use an example”.');
    $('#connection').setAttribute('aria-invalid','true');
    $('#connection').focus();
  } else if (event.target.id === 'amount') {
    if (!plan()) { preview(true); $('#cash').focus(); return; }
    render(3);
  } else if (event.target.id === 'confirm') {
    const phone = $('#wallet-phone');
    if (phone.value.trim() && !/^\d{9}$/.test(localPhone(phone.value))) {
      $('#wallet-error').textContent = t('Saisissez les 9 chiffres après +242 ou laissez ce champ vide.', 'Enter 9 digits after +242 or leave this field blank.');
      phone.setAttribute('aria-invalid','true');
      phone.focus();
      return;
    }
    network = new FormData(event.target).get('network');
    if (!Object.hasOwn(networks,network)) return;
    const previous = JSON.stringify(events);
    loadPayments();
    const payment = plan();
    if (unreadable || JSON.stringify(events)!==previous || !payment) {
      resetForm();
      show(t('Solde modifié','Balance changed'),'<p>'+t('Vérifiez le nouveau solde avant de continuer.', 'Review the updated balance before continuing.')+'</p>');
      return;
    }
    savePayments([...events, {amount:payment.amount,feeBps:payment.feeBps,target,network,date:Date.now()}]);
    receipt(state.receipts[0]);
  }
});
window.addEventListener('storage', event => {
  if ((event.key !== key && event.key !== null) || !saved) return;
  loadPayments();
  if (step!==1) resetForm();
  else modal.close();
});
document.addEventListener('click', event => {
  const trigger = event.target.closest('[data-action]');
  if (!trigger) return;
  switch (trigger.dataset.action) {
    case 'close': modal.close(); break;
    case 'login':
    case 'signup':
    case 'account': accountDialog(trigger.dataset.action); break;
    case 'start-demo':
      signedIn = true;
      if (step===1) { loadPayments(); resetForm(); }
      else { accountNav(); accountDialog('account'); }
      break;
    case 'logout':
      signedIn = false;
      amount = network = '';
      target = 'all';
      render(1);
      $('#connection').value = '';
      break;
    case 'recover': recoverConnection(); break;
    case 'use-phone':
      $('#phone').value = demoPhone;
      $('#phone').dispatchEvent(new Event('input', {bubbles:true}));
      $('#phone').focus();
      break;
    case 'sample':
      modal.close();
      $('#connection').value = example;
      $('#connection').removeAttribute('aria-invalid');
      $('#error').textContent = '';
      $('#connection').focus();
      break;
    case 'pay':
    case 'modify': render(2); break;
    case 'pdf': downloadRecent(trigger); break;
    case 'full':
    case 'preset':
      amount = String(trigger.dataset.value || billing.limit(state.bills,target));
      refreshAmount();
      break;
    case 'continue': resetForm(); break;
    case 'bills': bills(); break;
    case 'detail': detail(); break;
    case 'history': historyDialog(); break;
    case 'read': receipt(allReceipts()[Number(trigger.dataset.index)]); break;
    case 'clear':
      show(t('Réinitialiser la démo ?', 'Reset the demo?'),'<p>'+t('Les versements effectués dans ce navigateur seront effacés. Le solde sera rétabli à ', 'Payments made in this browser will be cleared. The balance will return to ')+money(billing.initial)+'.</p>'+
        action('confirm-clear',t('Réinitialiser','Reset'),'primary')+action('close',t('Annuler','Cancel')));
      break;
    case 'confirm-clear': savePayments([]); resetForm(); break;
    case 'faq': help(); break;
    case 'privacy': show(t('Confidentialité','Privacy'),'<p>'+t('Utilisez les numéros fictifs proposés. Le téléphone saisi reste sur cette page et n’est pas enregistré. Aucun débit réel ne sera effectué. Les versements de démonstration sont conservés dans ce navigateur. Vous pouvez les supprimer dans « Mes versements ».', 'Use the demo numbers. Phone details stay on this page and are never saved. No actual charges will be made. Demo payments are stored in this browser. You can remove them from “My payments”.')+'</p>'); break;
  }
});
loadPayments();
render(1,false);
