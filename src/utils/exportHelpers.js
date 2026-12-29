import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import QRCode from 'qrcode';

export function exportToExcel(rows, sheetName, fileName) {
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, `${fileName}.xlsx`);
}

export function downloadSampleMembersExcel() {
  const sample = [
    { Name: 'राम कुमार शर्मा', Mobile: '9876543210', Rank: 'HC-102', PreviousDue: 0 },
    { Name: 'सुरेश सिंह यादव', Mobile: '9812345678', Rank: 'CT-455', PreviousDue: 500 },
  ];
  exportToExcel(sample, 'Members', 'police_mess_members_sample');
}

export function parseMembersExcel(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const wb = XLSX.read(data, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const json = XLSX.utils.sheet_to_json(ws, { defval: '' });
        const parsed = json
          .map((row) => {
            const name =
              row.Name || row.name || row['नाम'] || row['Member Name'] || '';
            const mobile = String(
              row.Mobile || row.mobile || row['मोबाइल'] || row['Phone'] || ''
            ).replace(/\D/g, '');
            const rank = String(
              row.Rank || row.rank || row['पद'] || row['BeltNo'] || ''
            );
            const previousDue = Number(
              row.PreviousDue || row.previousDue || row['बकाया'] || 0
            );
            return {
              name: String(name).trim(),
              mobile: mobile.slice(-10),
              rank: rank.trim(),
              previousDue: Number.isFinite(previousDue) ? previousDue : 0,
            };
          })
          .filter((m) => m.name && m.mobile.length >= 10);
        resolve(parsed);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
}

export function exportA4Pdf({ title, subtitle, metaLines = [], columns, rows, fileName, footerNote }) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  doc.setFontSize(15);
  doc.text(title, 14, 16);
  if (subtitle) {
    doc.setFontSize(10);
    doc.setTextColor(80);
    doc.text(subtitle, 14, 22);
  }
  let y = 28;
  doc.setFontSize(9);
  doc.setTextColor(40);
  metaLines.forEach((line) => {
    doc.text(line, 14, y);
    y += 5;
  });

  autoTable(doc, {
    startY: y + 2,
    head: [columns],
    body: rows,
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    headStyles: { fillColor: [15, 41, 74], textColor: 255 },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { left: 14, right: 14 },
  });

  if (footerNote) {
    const finalY = doc.lastAutoTable?.finalY || y + 20;
    doc.setFontSize(9);
    doc.text(footerNote, 14, Math.min(finalY + 12, 280));
  }
  doc.save(`${fileName}.pdf`);
}

export function buildUpiUri({ upiId, payeeName, amount, note }) {
  if (!upiId) return '';
  const params = new URLSearchParams({
    pa: upiId.trim(),
    pn: (payeeName || 'Police Mess').trim(),
    am: Number(amount || 0).toFixed(2),
    cu: 'INR',
    tn: (note || 'Police Mess Bill').slice(0, 50),
  });
  return `upi://pay?${params.toString()}`;
}

export async function generateQrDataUrl(text) {
  if (!text) return '';
  return QRCode.toDataURL(text, { width: 320, margin: 2 });
}

export function buildWhatsAppBillUrl({
  mobile,
  memberName,
  messName,
  periodFrom,
  periodTo,
  dietsCount,
  perDietRate,
  currentAmount,
  previousDue,
  totalAmount,
  upiId,
}) {
  const cleanMobile = String(mobile || '').replace(/\D/g, '').slice(-10);
  const upiUri = buildUpiUri({
    upiId,
    payeeName: messName,
    amount: totalAmount,
    note: `Mess Bill ${periodFrom} to ${periodTo}`,
  });

  const lines = [
    `*${messName} - मेस बिल विवरण*`,
    `नाम: *${memberName}*`,
    `अवधि: ${periodFrom} से ${periodTo}`,
    `कुल डाइट: *${dietsCount}* (दर: ₹${perDietRate.toFixed(2)}/डाइट)`,
    `वर्तमान बिल: ₹${currentAmount.toFixed(2)}`,
    `पिछला बकाया: ₹${previousDue.toFixed(2)}`,
    `*कुल देय राशि: ₹${totalAmount.toFixed(2)}*`,
    upiId ? `\nUPI ID: *${upiId}*` : '',
    upiUri ? `पेमेंट लिंक: ${upiUri}` : '',
    `\nकृपया समय पर भुगतान करें। धन्यवाद!`,
  ]
    .filter(Boolean)
    .join('\n');

  const phone = cleanMobile ? `91${cleanMobile}` : '';
  return `https://wa.me/${phone}?text=${encodeURIComponent(lines)}`;
}
