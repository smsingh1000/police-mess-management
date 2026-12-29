import React, { useState, useMemo } from 'react';
import {
  QrCode,
  MessageCircle,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  ArrowRight,
  X,
} from 'lucide-react';
import { getLocalDateStr, getMonthStartStr, formatDateHindi } from '../utils/dateHelpers';
import {
  exportToExcel,
  exportA4Pdf,
  buildUpiUri,
  generateQrDataUrl,
  buildWhatsAppBillUrl,
} from '../utils/exportHelpers';

export default function BillingTab({
  mess,
  isManager,
  currentMember,
  members,
  attendance,
  expenses,
  payments,
  onTogglePaymentStatus,
  onCarryForwardUnpaid,
}) {
  const [fromDate, setFromDate] = useState(getMonthStartStr());
  const [toDate, setToDate] = useState(getLocalDateStr(0));
  const [qrModal, setQrModal] = useState(null);

  const setPresetDays = (days) => {
    setFromDate(getLocalDateStr(-(days - 1)));
    setToDate(getLocalDateStr(0));
  };

  const billingData = useMemo(() => {
    const periodExpenses = expenses.filter(
      (e) => e.date >= fromDate && e.date <= toDate
    );
    const totalExpense = periodExpenses.reduce(
      (sum, e) => sum + Number(e.amount || 0),
      0
    );

    const periodAtt = attendance.filter(
      (a) => a.date >= fromDate && a.date <= toDate
    );

    const memberStats = members.map((m) => {
      const mAtt = periodAtt.filter((a) => a.memberId === m.id);
      let morning = 0;
      let evening = 0;
      let extra = 0;
      mAtt.forEach((a) => {
        if (a.morning) morning += 1;
        if (a.evening) evening += 1;
        extra += Number(a.extra || 0);
      });
      const totalDiets = morning + evening + extra;
      return { member: m, morning, evening, extra, totalDiets };
    });

    const totalDiets = memberStats.reduce((sum, s) => sum + s.totalDiets, 0);
    const perDietRate = totalDiets > 0 ? totalExpense / totalDiets : 0;

    const rows = memberStats
      .filter((s) => isManager || (currentMember && s.member.id === currentMember.id))
      .map((s) => {
        const currentAmount = s.totalDiets * perDietRate;
        const previousDue = Number(s.member.previousDue || 0);
        const totalAmount = currentAmount + previousDue;
        const payId = `${mess.id}_${s.member.id}_${fromDate}_${toDate}`;
        const payRec = payments.find((p) => p.id === payId);
        const status = payRec?.status || 'pending';
        return {
          ...s,
          currentAmount,
          previousDue,
          totalAmount,
          payId,
          status,
        };
      });

    return { totalExpense, totalDiets, perDietRate, rows };
  }, [mess.id, members, attendance, expenses, payments, fromDate, toDate, isManager, currentMember]);

  const openQrModal = async (row) => {
    const upiUri = buildUpiUri({
      upiId: mess.upiId,
      payeeName: mess.payeeName || mess.name,
      amount: row.totalAmount,
      note: `${mess.stationCode} ${row.member.name}`,
    });
    const qrDataUrl = upiUri ? await generateQrDataUrl(upiUri) : '';
    setQrModal({ row, upiUri, qrDataUrl });
  };

  const handleExportExcel = () => {
    const rows = billingData.rows.map((r, i) => ({
      'क्र.': i + 1,
      'नाम': r.member.name,
      'रैंक': r.member.rank || '-',
      'मोबाइल': r.member.mobile,
      'सुबह': r.morning,
      'शाम': r.evening,
      'एक्स्ट्रा': r.extra,
      'कुल डाइट': r.totalDiets,
      'दर (₹)': billingData.perDietRate.toFixed(2),
      'वर्तमान बिल (₹)': r.currentAmount.toFixed(2),
      'पिछला बकाया (₹)': r.previousDue.toFixed(2),
      'कुल देय (₹)': r.totalAmount.toFixed(2),
      'स्थिति': r.status === 'paid' ? 'Paid' : 'Pending',
    }));
    exportToExcel(rows, 'MessBilling', `mess_bill_${fromDate}_to_${toDate}`);
  };

  const handleExportPdf = () => {
    exportA4Pdf({
      title: `${mess.name} - Diet & Billing Statement`,
      subtitle: `Station Code: ${mess.stationCode} | Period: ${formatDateHindi(fromDate)} to ${formatDateHindi(toDate)}`,
      metaLines: [
        `Total Expense: Rs. ${billingData.totalExpense.toFixed(2)}  |  Total Diets: ${billingData.totalDiets}  |  Rate per Diet: Rs. ${billingData.perDietRate.toFixed(2)}`,
        mess.upiId ? `UPI ID for Payment: ${mess.upiId}` : '',
      ].filter(Boolean),
      columns: ['#', 'Name', 'Rank', 'Mobile', 'Diets', 'Current (Rs)', 'Prev Due', 'Total (Rs)', 'Status'],
      rows: billingData.rows.map((r, i) => [
        i + 1,
        r.member.name,
        r.member.rank || '-',
        r.member.mobile,
        r.totalDiets,
        r.currentAmount.toFixed(2),
        r.previousDue.toFixed(2),
        r.totalAmount.toFixed(2),
        r.status === 'paid' ? 'PAID' : 'PENDING',
      ]),
      fileName: `mess_bill_${fromDate}_to_${toDate}`,
      footerNote: 'Mess Manager Signature: ______________________    Officer-in-Charge: ______________________',
    });
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              डाइट कैलकुलेशन, बिलिंग व UPI पेमेंट
            </h2>
            <p className="text-xs text-slate-500">
              कुल खर्च ÷ कुल खाई गई डाइट = प्रति डाइट दर (सदस्यों के नाम व बकाया सहित)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPresetDays(10)}
              className="px-2.5 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              10 दिन
            </button>
            <button
              type="button"
              onClick={() => {
                setFromDate(getMonthStartStr());
                setToDate(getLocalDateStr(0));
              }}
              className="px-2.5 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              यह माह
            </button>
            <button
              type="button"
              onClick={() => setPresetDays(60)}
              className="px-2.5 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              2 माह
            </button>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm"
            />
            <span className="text-slate-400">से</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm"
            />
          </div>
        </div>

        {/* Formula Banner */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-slate-900 text-white rounded-xl p-4">
            <div className="text-xs text-slate-300">कुल खर्च (Total Expense)</div>
            <div className="text-2xl font-bold mt-1">₹{billingData.totalExpense.toFixed(2)}</div>
          </div>
          <div className="bg-[#0f294a] text-white rounded-xl p-4">
            <div className="text-xs text-slate-300">कुल खाई गई डाइट (Total Diets)</div>
            <div className="text-2xl font-bold mt-1">{billingData.totalDiets} डाइट</div>
          </div>
          <div className="bg-amber-500 text-slate-950 rounded-xl p-4">
            <div className="text-xs font-semibold">प्रति डाइट दर (Per Diet Cost)</div>
            <div className="text-2xl font-bold mt-1">₹{billingData.perDietRate.toFixed(2)} / डाइट</div>
          </div>
        </div>

        {isManager && (
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleExportExcel}
                className="px-3.5 py-2 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-sm font-semibold flex items-center gap-1.5 hover:bg-emerald-100"
              >
                <Download className="w-4 h-4" /> Excel एक्सपोर्ट
              </button>
              <button
                type="button"
                onClick={handleExportPdf}
                className="px-3.5 py-2 bg-rose-50 text-rose-700 border border-rose-200 rounded-lg text-sm font-semibold flex items-center gap-1.5 hover:bg-rose-100"
              >
                <FileText className="w-4 h-4" /> A4 PDF डाउनलोड
              </button>
            </div>
            <button
              type="button"
              onClick={() => onCarryForwardUnpaid(billingData.rows)}
              className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-sm font-semibold flex items-center gap-1.5 shadow-sm"
            >
              <ArrowRight className="w-4 h-4" /> बकाया अगले माह में जोड़ें (Carry Forward)
            </button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                <th className="p-3">सदस्य</th>
                <th className="p-3 text-center">डाइट (सु/शा/ए)</th>
                <th className="p-3 text-right">वर्तमान बिल</th>
                <th className="p-3 text-right">पिछला बकाया</th>
                <th className="p-3 text-right">कुल देय (₹)</th>
                <th className="p-3 text-center">स्थिति</th>
                <th className="p-3 text-right">QR व WhatsApp</th>
              </tr>
            </thead>
            <tbody>
              {billingData.rows.map((r) => {
                const waUrl = buildWhatsAppBillUrl({
                  mobile: r.member.mobile,
                  memberName: r.member.name,
                  messName: mess.name,
                  periodFrom: formatDateHindi(fromDate),
                  periodTo: formatDateHindi(toDate),
                  dietsCount: r.totalDiets,
                  perDietRate: billingData.perDietRate,
                  currentAmount: r.currentAmount,
                  previousDue: r.previousDue,
                  totalAmount: r.totalAmount,
                  upiId: mess.upiId,
                });

                return (
                  <tr key={r.member.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="p-3">
                      <div className="font-semibold text-slate-900">{r.member.name}</div>
                      <div className="text-xs text-slate-500">
                        {r.member.rank || '-'} • {r.member.mobile}
                      </div>
                    </td>
                    <td className="p-3 text-center">
                      <span className="font-bold text-[#0f294a]">{r.totalDiets}</span>
                      <div className="text-[11px] text-slate-500">
                        ({r.morning}/{r.evening}/{r.extra})
                      </div>
                    </td>
                    <td className="p-3 text-right">₹{r.currentAmount.toFixed(2)}</td>
                    <td className="p-3 text-right text-amber-700 font-medium">
                      ₹{r.previousDue.toFixed(2)}
                    </td>
                    <td className="p-3 text-right font-bold text-slate-900 text-base">
                      ₹{r.totalAmount.toFixed(2)}
                    </td>
                    <td className="p-3 text-center">
                      {isManager ? (
                        <button
                          type="button"
                          onClick={() =>
                            onTogglePaymentStatus({
                              payId: r.payId,
                              member: r.member,
                              periodFrom: fromDate,
                              periodTo: toDate,
                              dietsCount: r.totalDiets,
                              perDietRate: billingData.perDietRate,
                              currentAmount: r.currentAmount,
                              previousDue: r.previousDue,
                              totalAmount: r.totalAmount,
                              nextStatus: r.status === 'paid' ? 'pending' : 'paid',
                            })
                          }
                          className={`px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1 ${
                            r.status === 'paid'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {r.status === 'paid' ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" /> भुगतान हो गया
                            </>
                          ) : (
                            <>
                              <Clock className="w-3.5 h-3.5" /> बकाया (Pending)
                            </>
                          )}
                        </button>
                      ) : (
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                            r.status === 'paid'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {r.status === 'paid' ? 'भुगतान हो गया' : 'बकाया'}
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openQrModal(r)}
                          className="px-2.5 py-1.5 bg-[#0f294a] hover:bg-[#163a66] text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <QrCode className="w-3.5 h-3.5" /> QR
                        </button>
                        {isManager && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                          >
                            <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {billingData.rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-slate-500">
                    कोई बिलिंग डेटा उपलब्ध नहीं है।
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Dynamic QR Modal */}
      {qrModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl relative">
            <button
              type="button"
              onClick={() => setQrModal(null)}
              className="absolute right-4 top-4 p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-slate-900 mb-1">
              पेमेंट QR कोड — {qrModal.row.member.name}
            </h3>
            <p className="text-sm text-slate-600 mb-4">
              कुल देय राशि: <span className="font-bold text-[#0f294a] text-lg">₹{qrModal.row.totalAmount.toFixed(2)}</span>
            </p>

            {qrModal.qrDataUrl ? (
              <div className="flex flex-col items-center bg-slate-50 border border-slate-200 rounded-xl p-4 mb-4">
                <img
                  src={qrModal.qrDataUrl}
                  alt="Dynamic UPI QR"
                  className="w-56 h-56 rounded-lg bg-white p-2 border border-slate-200"
                />
                <div className="text-xs text-slate-500 mt-2 font-mono">UPI: {mess.upiId}</div>
                <a
                  href={qrModal.qrDataUrl}
                  download={`QR_${qrModal.row.member.name}_${qrModal.row.totalAmount.toFixed(0)}.png`}
                  className="mt-3 px-4 py-2 bg-[#0f294a] text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4" /> QR डाउनलोड करें (WhatsApp के लिए)
                </a>
              </div>
            ) : mess.staticQrDataUrl ? (
              <div className="flex flex-col items-center bg-slate-50 border border-slate-200 rounded-xl p-4 mb-4">
                <img
                  src={mess.staticQrDataUrl}
                  alt="Mess Static QR"
                  className="max-h-56 rounded-lg"
                />
                <p className="text-xs text-amber-700 mt-2">
                  डायनामिक QR के लिए मेस सेटिंग्स में UPI ID डालें।
                </p>
              </div>
            ) : (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-800 mb-4">
                मेस सेटिंग्स में UPI ID या स्टैटिक QR कोड अभी सेट नहीं है।
              </div>
            )}

            <a
              href={buildWhatsAppBillUrl({
                mobile: qrModal.row.member.mobile,
                memberName: qrModal.row.member.name,
                messName: mess.name,
                periodFrom: formatDateHindi(fromDate),
                periodTo: formatDateHindi(toDate),
                dietsCount: qrModal.row.totalDiets,
                perDietRate: billingData.perDietRate,
                currentAmount: qrModal.row.currentAmount,
                previousDue: qrModal.row.previousDue,
                totalAmount: qrModal.row.totalAmount,
                upiId: mess.upiId,
              })}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl flex items-center justify-center gap-2 text-sm"
            >
              <MessageCircle className="w-4 h-4" /> WhatsApp पर बिल भेजें
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
