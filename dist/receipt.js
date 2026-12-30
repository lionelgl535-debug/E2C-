'use strict';

// All coordinates are in A4 points, measured from the top of the sheet.
async function receiptPDF(record, english) {
  const {PDFDocument, StandardFonts, rgb, PageSizes} = PDFLib;
  const doc = await PDFDocument.create();
  const page = doc.addPage(PageSizes.A4);
  const {width,height} = page.getSize();
  const [regular, bold, logo] = await Promise.all([
    doc.embedFont(StandardFonts.TimesRoman),
    doc.embedFont(StandardFonts.TimesRomanBold),
    doc.embedPng(receiptLogo)
  ]);
  const tr = (fr,en) => english ? en : fr;
  doc.setTitle(tr('Reçu de démonstration','Demo receipt') + ' · ' + record.id);
  doc.setCreator('E²C · Démonstration');
  const black = rgb(0,0,0), blue = rgb(.05,.12,.57);
  const shade = rgb(.91,.925,.945);
  const left = 48, right = width-48, x1 = left+10, x2 = right-10;
  function box(x,top,w,h,color) {
    page.drawRectangle({x,y:height-top-h,width:w,height:h,color});
  }
  function rule(top,from=left,to=right) {
    page.drawLine({start:{x:from,y:height-top},end:{x:to,y:height-top},thickness:.7,color:black});
  }
  function text(value,x,top,size=12,font=regular,align='left',color=black) {
    const str = value.replace(/[\u202f\u00a0]/g,' ');
    const w = font.widthOfTextAtSize(str,size);
    const shift = align==='right' ? w : align==='center' ? w/2 : 0;
    page.drawText(str,{x:x-shift,y:height-top,size,font,color});
  }
  const end = (value,x,top,size,font) => text(value,x,top,size,font,'right');

  text(tr('REÇU','RECEIPT'),x1,109,54,bold);
  page.drawImage(logo,{x:x2-170,y:height-120,width:170,height:170*logo.height/logo.width});
  text(tr('N° ','No. ')+record.id,x1,162,13,bold);
  end(record.date+' (Brazzaville)',x2,162,11.5);
  rule(184);

  text(tr('ÉMETTEUR','ISSUER'),x1,225,12,bold);
  text('Énergie Électrique du Congo',x1,250,14,bold);
  text('E²C SAU',x1,269);
  text(tr('Paiement de factures d’électricité','Electricity bill payment'),x1,287);
  end(tr('DESTINATAIRE','RECIPIENT'),x2,225,12,bold);
  end(record.customer,x2,250,14,bold);
  end(tr('N° branchement ','Connection no. ')+record.connection,x2,269);
  end(tr('Abonné basse tension','Low-voltage customer'),x2,287);

  rule(328);
  text(tr('RÈGLEMENT SIMULÉ','SIMULATED PAYMENT'),x1,370,13,bold);
  text(record.operator,x1,401,13,bold);
  text('Mobile Money',x1,422);
  if (record.billLabel) text(record.billLabel,x1,449,12,bold);
  text(tr('Montant versé','Payment amount'),268,370,13);
  end(record.amount,x2,370,13);
  text(record.feeLabel,268,401,13);
  end(record.fee,x2,401,13);
  box(258,422,right-258,44,shade);
  text(tr('TOTAL PAYÉ (SIMULATION)','TOTAL PAID (DEMO)'),268,449,11.5,bold);
  end(record.total,x2,449,14,bold);

  rule(498);
  const prior = 299, payment = 418;
  text(tr('SOLDE DU COMPTE','ACCOUNT BALANCE'),x1,536,13,bold);
  end(tr('Résumé','Summary'),prior,536,13,bold);
  end(tr('Versement','Payment'),payment,536,13,bold);
  end(tr('Reste','Remaining'),x2,536,13,bold);
  text(tr('Dettes antérieures','Arrears'),x1,568,13);
  end(record.previousArrears,prior,568,13);
  end(record.paidArrears,payment,568,13);
  end(record.arrears,x2,568,13);
  text(tr('Facture en cours','Current bill'),x1,596,13);
  end(record.previousCurrent,prior,596,13);
  end(record.paidCurrent,payment,596,13);
  end(record.current,x2,596,13);
  box(left,611,right-left,44,shade);
  text('Total',x1,638,13,bold);
  end(record.before,prior,638,14,bold);
  end(record.amount,payment,638,14,bold);
  end(record.due,x2,638,14,bold);
  rule(684);

  text(tr('Service client','Customer service'),x1,731,13,bold);
  text('4242',x1,764,28,bold,'left',blue);
  end('E²C SAU',440,732,13,bold);
  end('e2c.cg',440,752,12);
  // Vector modules stay crisp on screen and in print. Only the official URL is encoded.
  const scale = 3;
  receiptQR.forEach((line,y)=>{
    for (const run of line.matchAll(/1+/g)) {
      box(460+run.index*scale,702+y*scale,run[0].length*scale,scale,black);
    }
  });
  text(tr('Démonstration · Aucun débit réel. Ce reçu ne constitue pas une preuve de paiement.',
          'Demo · No real charges. This receipt is not proof of payment.'),
       width/2,809,10,regular,'center',rgb(.28,.3,.35));
  return doc.save();
}
