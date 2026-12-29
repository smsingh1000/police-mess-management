import React, { useState } from 'react';
import {
  Package,
  RefreshCw,
  Settings,
  Share2,
  Trash2,
  FileText,
  Download,
  Copy,
  Check,
} from 'lucide-react';
import { getLocalDateStr, formatDateHindi } from '../utils/dateHelpers';
import { exportToExcel, exportA4Pdf } from '../utils/exportHelpers';

export default function StockHandoverSettingsTab({
  mess,
  isManager,
  stockItems,
  handovers,
  onAddStockItem,
  onDeleteStockItem,
  onSaveHandover,
  onUpdateMessSettings,
}) {
  // Stock form
  const [stName, setStName] = useState('');
  const [stQty, setStQty] = useState('');
  const [stUnit, setStUnit] = useState('kg');
  const [stVal, setStVal] = useState('');

  // Handover form
  const [hoDate, setHoDate] = useState(getLocalDateStr(0));
  const [outgoing, setOutgoing] = useState(mess.managerName || '');
  const [incoming, setIncoming] = useState('');
  const [cashBal, setCashBal] = useState(String(mess.cashBalance || 0));
  const [pendingDues, setPendingDues] = useState('0');
  const [remarks, setRemarks] = useState('');

  // Mess Settings
  const [messName, setMessName] = useState(mess.name);
  const [managerName, setManagerName] = useState(mess.managerName || '');
  const [managerMobile, setManagerMobile] = useState(mess.managerMobile || '');
  const [upiId, setUpiId] = useState(mess.upiId || '');
  const [payeeName, setPayeeName] = useState(mess.payeeName || mess.name);
  const [morningCutoff, setMorningCutoff] = useState(mess.morningCutoff || '09:00');
  const [eveningCutoff, setEveningCutoff] = useState(mess.eveningCutoff || '17:00');
  const [staticQrDataUrl, setStaticQrDataUrl] = useState(mess.staticQrDataUrl || '');
  const [copied, setCopied] = useState(false);

  const totalStockValue = stockItems.reduce((s, i) => s + Number(i.estimatedValue || 0), 0);

  const shareUrl = `${window.location.origin}/?code=${encodeURIComponent(mess.stationCode)}`;

  const handleCopyShare = () => {
    navigator.clipboard?.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleQrUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setStaticQrDataUrl(String(ev.target.result || ''));
    };
    reader.readAsDataURL(file);
  };

  const handleAddStock = (e) => {
    e.preventDefault();
    if (!stName.trim()) return;
    onAddStockItem({
      itemName: stName.trim(),
      quantity: Number(stQty || 0),
      unit: stUnit,
      estimatedValue: Number(stVal || 0),
    });
    setStName('');
    setStQty('');
    setStVal('');
  };

  const handleHandoverSubmit = (e) => {
    e.preventDefault();
    if (!outgoing.trim() || !incoming.trim()) return;
    onSaveHandover({
      date: hoDate,
      outgoingManager: outgoing.trim(),
      incomingManager: incoming.trim(),
      stockTotalValue: totalStockValue,
      cashBalance: Number(cashBal || 0),
      pendingDuesTotal: Number(pendingDues || 0),
      remarks: remarks.trim(),
      stockSnapshot: JSON.stringify(
        stockItems.map((s) => `${s.itemName}: ${s.quantity} ${s.unit} (Rs.${s.estimatedValue})`)
      ),
    });
    setIncoming('');
    setRemarks('');
  };

  const exportHandoverPdf = (ho) => {
    exportA4Pdf({
      title: `${mess.name} - Mess Charge Handover Report`,
      subtitle: `Station Code: ${mess.stationCode} | Date: ${formatDateHindi(ho.date)}`,
      metaLines: [
        `Outgoing Manager: ${ho.outgoingManager}  -->  Incoming Manager: ${ho.incomingManager}`,
        `Available Stock Value: Rs. ${Number(ho.stockTotalValue).toFixed(2)} | Cash Balance: Rs. ${Number(ho.cashBalance).toFixed(2)} | Pending Dues: Rs. ${Number(ho.pendingDuesTotal || 0).toFixed(2)}`,
        ho.remarks ? `Remarks: ${ho.remarks}` : '',
      ].filter(Boolean),
      columns: ['#', 'Available Stock Item', 'Qty', 'Unit', 'Est. Value (Rs.)'],
      rows: stockItems.map((s, i) => [
        i + 1,
        s.itemName,
        s.quantity,
        s.unit,
        Number(s.estimatedValue).toFixed(2),
      ]),
      fileName: `handover_${ho.date}`,
      footerNote: `Outgoing Sign: _______________   Incoming Sign: _______________   Officer Sign: _______________`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Share Link Card */}
      <div className="bg-gradient-to-r from-[#0f294a] to-[#1e3a5f] text-white rounded-2xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-300 flex items-center gap-1.5">
            <Share2 className="w-4 h-4 text-amber-400" />
            अन्य पुलिस कर्मियों या थानों के साथ शेयर करें
          </div>
          <div className="font-bold text-lg mt-0.5">
            थाना कोड: <span className="font-mono text-amber-400">{mess.stationCode}</span>
          </div>
          <div className="text-xs text-slate-300 break-all mt-1">{shareUrl}</div>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleCopyShare}
            className="px-4 py-2 bg-white text-[#0f294a] font-semibold rounded-xl text-sm flex items-center gap-1.5"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            {copied ? 'लिंक कॉपी हुआ!' : 'लिंक कॉपी करें'}
          </button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(
              `${mess.name} से जुड़ें!\nथाना कोड: *${mess.stationCode}*\nलिंक: ${shareUrl}`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-xl text-sm"
          >
            WhatsApp पर भेजें
          </a>
        </div>
      </div>

      {/* Stock Inventory */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-[#0f294a]" />
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                बचा हुआ राशन व स्टॉक (Available Stock: ₹{totalStockValue.toFixed(2)})
              </h2>
              <p className="text-xs text-slate-500">
                मेस में अभी उपलब्ध सामान व उसकी अनुमानित कीमत
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              exportToExcel(
                stockItems.map((s, i) => ({
                  'क्र.': i + 1,
                  'सामान': s.itemName,
                  'मात्रा': s.quantity,
                  'इकाई': s.unit,
                  'अनुमानित मूल्य (₹)': s.estimatedValue,
                })),
                'Stock',
                `stock_${getLocalDateStr(0)}`
              )
            }
            className="px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-semibold flex items-center gap-1"
          >
            <Download className="w-4 h-4" /> Excel
          </button>
        </div>

        {isManager && (
          <form onSubmit={handleAddStock} className="grid sm:grid-cols-5 gap-3 mb-4">
            <input
              required
              value={stName}
              onChange={(e) => setStName(e.target.value)}
              placeholder="सामान का नाम (जैसे: आटा)"
              className="sm:col-span-2 px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <div className="flex gap-1">
              <input
                type="number"
                step="0.01"
                required
                value={stQty}
                onChange={(e) => setStQty(e.target.value)}
                placeholder="मात्रा"
                className="w-1/2 px-2 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <select
                value={stUnit}
                onChange={(e) => setStUnit(e.target.value)}
                className="w-1/2 px-1.5 py-2 border border-slate-300 rounded-lg text-sm"
              >
                <option value="kg">kg</option>
                <option value="liter">L</option>
                <option value="pcs">pcs</option>
                <option value="cylinder">सिलेंडर</option>
              </select>
            </div>
            <input
              type="number"
              required
              value={stVal}
              onChange={(e) => setStVal(e.target.value)}
              placeholder="बचा मूल्य (₹)"
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <button
              type="submit"
              className="py-2 px-4 bg-[#0f294a] text-white font-semibold rounded-lg text-sm"
            >
              + स्टॉक जोड़ें
            </button>
          </form>
        )}

        <div className="divide-y divide-slate-100">
          {stockItems.map((s) => (
            <div key={s.id} className="py-2.5 flex items-center justify-between text-sm">
              <div>
                <span className="font-semibold text-slate-900">{s.itemName}</span> —{' '}
                <span>
                  {s.quantity} {s.unit}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-bold text-slate-800">₹{Number(s.estimatedValue).toFixed(2)}</span>
                {isManager && (
                  <button
                    type="button"
                    onClick={() => onDeleteStockItem(s.id)}
                    className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
          {stockItems.length === 0 && (
            <div className="py-4 text-center text-sm text-slate-500">कोई स्टॉक दर्ज नहीं है।</div>
          )}
        </div>
      </div>

      {/* Mess Handover */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 md:p-6">
        <div className="flex items-center gap-2 mb-4">
          <RefreshCw className="w-5 h-5 text-amber-600" />
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              मेस सुपुर्दगी / चार्ज हैंडओवर (Mess Handover)
            </h2>
            <p className="text-xs text-slate-500">
              नए मेस मैनेजर को चार्ज देते समय बचा राशन, नकद बैलेंस व बकाया का पूरा A4 रिकॉर्ड बनाएं
            </p>
          </div>
        </div>

        {isManager && (
          <form onSubmit={handleHandoverSubmit} className="grid sm:grid-cols-2 md:grid-cols-3 gap-3 mb-5 p-4 bg-slate-50 rounded-xl border border-slate-200">
            <input
              type="date"
              value={hoDate}
              onChange={(e) => setHoDate(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            />
            <input
              required
              value={outgoing}
              onChange={(e) => setOutgoing(e.target.value)}
              placeholder="चार्ज देने वाला मैनेजर *"
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            />
            <input
              required
              value={incoming}
              onChange={(e) => setIncoming(e.target.value)}
              placeholder="चार्ज लेने वाला नया मैनेजर *"
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            />
            <input
              type="number"
              value={cashBal}
              onChange={(e) => setCashBal(e.target.value)}
              placeholder="बचा नकद बैलेंस (₹)"
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            />
            <input
              type="number"
              value={pendingDues}
              onChange={(e) => setPendingDues(e.target.value)}
              placeholder="कुल बकाया वसूली (₹)"
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            />
            <input
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="टिप्पणी (Remarks)"
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            />
            <div className="sm:col-span-2 md:col-span-3 flex justify-end">
              <button
                type="submit"
                className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-lg text-sm"
              >
                हैंडओवर रिकॉर्ड सेव करें
              </button>
            </div>
          </form>
        )}

        <div className="space-y-3">
          {handovers.map((ho) => (
            <div
              key={ho.id}
              className="p-4 border border-slate-200 rounded-xl flex flex-wrap items-center justify-between gap-3"
            >
              <div>
                <div className="font-bold text-slate-900">
                  {ho.outgoingManager} ➔ {ho.incomingManager} ({formatDateHindi(ho.date)})
                </div>
                <div className="text-xs text-slate-600 mt-1">
                  स्टॉक मूल्य: ₹{Number(ho.stockTotalValue).toFixed(2)} • नकद: ₹
                  {Number(ho.cashBalance).toFixed(2)} • बकाया: ₹
                  {Number(ho.pendingDuesTotal || 0).toFixed(2)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => exportHandoverPdf(ho)}
                className="px-3 py-1.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-lg text-xs font-semibold flex items-center gap-1.5"
              >
                <FileText className="w-4 h-4" /> A4 हैंडओवर PDF
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Mess Settings & UPI */}
      {isManager && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 md:p-6">
          <div className="flex items-center gap-2 mb-4">
            <Settings className="w-5 h-5 text-[#0f294a]" />
            <h2 className="text-lg font-bold text-slate-900">
              मेस सेटिंग्स, कटऑफ समय व UPI QR सेटअप
            </h2>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onUpdateMessSettings({
                name: messName.trim(),
                managerName: managerName.trim(),
                managerMobile: managerMobile.trim(),
                upiId: upiId.trim(),
                payeeName: payeeName.trim(),
                morningCutoff,
                eveningCutoff,
                staticQrDataUrl,
              });
            }}
            className="grid sm:grid-cols-2 gap-4"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">मेस का नाम</label>
              <input
                value={messName}
                onChange={(e) => setMessName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">मैनेजर नाम</label>
              <input
                value={managerName}
                onChange={(e) => setManagerName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">UPI ID (डायनामिक QR के लिए)</label>
              <input
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="example@upi"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">UPI खाताधारक का नाम</label>
              <input
                value={payeeName}
                onChange={(e) => setPayeeName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">सुबह अटेंडेंस कटऑफ</label>
              <input
                type="time"
                value={morningCutoff}
                onChange={(e) => setMorningCutoff(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">शाम अटेंडेंस कटऑफ</label>
              <input
                type="time"
                value={eveningCutoff}
                onChange={(e) => setEveningCutoff(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                स्टैटिक QR कोड अपलोड करें (वैकल्पिक)
              </label>
              <input type="file" accept="image/*" onChange={handleQrUpload} className="text-sm" />
              {staticQrDataUrl && (
                <img src={staticQrDataUrl} alt="Static QR" className="mt-2 h-28 rounded border" />
              )}
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                className="px-6 py-2.5 bg-[#0f294a] hover:bg-[#163a66] text-white font-semibold rounded-xl text-sm"
              >
                सेटिंग्स सेव करें
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
