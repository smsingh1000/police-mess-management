import React, { useState } from 'react';
import { UserPlus, Upload, Download, FileText, Trash2 } from 'lucide-react';
import {
  exportToExcel,
  exportA4Pdf,
  downloadSampleMembersExcel,
  parseMembersExcel,
} from '../utils/exportHelpers';

export default function MembersTab({
  mess,
  isManager,
  members,
  onAddMember,
  onImportMembers,
  onDeleteMember,
}) {
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [rank, setRank] = useState('');
  const [previousDue, setPreviousDue] = useState('0');
  const [importing, setImporting] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !mobile.trim()) return;
    onAddMember({
      name: name.trim(),
      mobile: mobile.replace(/\D/g, '').slice(-10),
      rank: rank.trim(),
      previousDue: Number(previousDue || 0),
    });
    setName('');
    setMobile('');
    setRank('');
    setPreviousDue('0');
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const parsed = await parseMembersExcel(file);
      if (parsed.length === 0) {
        alert('Excel में कोई मान्य सदस्य (Name और 10 अंकों का Mobile) नहीं मिला।');
      } else {
        await onImportMembers(parsed);
        alert(`${parsed.length} सदस्य सफलतापूर्वक इम्पोर्ट हो गए!`);
      }
    } catch (err) {
      alert('Excel पढ़ने में त्रुटि: ' + err.message);
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  const handleExportExcel = () => {
    const rows = members.map((m, i) => ({
      'क्र.': i + 1,
      'Name': m.name,
      'Mobile': m.mobile,
      'Rank': m.rank || '',
      'PreviousDue': Number(m.previousDue || 0),
    }));
    exportToExcel(rows, 'Members', `${mess.stationCode}_members`);
  };

  const handleExportPdf = () => {
    exportA4Pdf({
      title: `${mess.name} - Personnel / Member Directory`,
      subtitle: `Station Code: ${mess.stationCode} | Total Members: ${members.length}`,
      columns: ['#', 'Name', 'Rank / Belt No.', 'Mobile Number', 'Previous Due (Rs.)'],
      rows: members.map((m, i) => [
        i + 1,
        m.name,
        m.rank || '-',
        m.mobile,
        Number(m.previousDue || 0).toFixed(2),
      ]),
      fileName: `${mess.stationCode}_members`,
    });
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              सदस्य प्रबंधन व Excel इम्पोर्ट/एक्सपोर्ट ({members.length})
            </h2>
            <p className="text-xs text-slate-500">
              हर पुलिस कर्मी का नाम, मोबाइल नंबर, रैंक जोड़ें या Excel से बल्क इम्पोर्ट करें
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {isManager && (
              <>
                <button
                  type="button"
                  onClick={downloadSampleMembersExcel}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold"
                >
                  सैंपल Excel डाउनलोड
                </button>
                <label className="px-3 py-2 bg-[#0f294a] hover:bg-[#163a66] text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
                  <Upload className="w-4 h-4" />
                  {importing ? 'इम्पोर्ट हो रहा है...' : 'Excel इम्पोर्ट करें'}
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </>
            )}
            <button
              type="button"
              onClick={handleExportExcel}
              className="px-3 py-2 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-semibold flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" /> Excel
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              className="px-3 py-2 bg-rose-50 text-rose-700 border border-rose-200 rounded-lg text-xs font-semibold flex items-center gap-1.5"
            >
              <FileText className="w-4 h-4" /> A4 PDF
            </button>
          </div>
        </div>

        {isManager && (
          <form onSubmit={handleSubmit} className="grid sm:grid-cols-2 md:grid-cols-5 gap-3 mb-6 p-4 bg-slate-50 rounded-xl border border-slate-200">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="पूरा नाम *"
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            />
            <input
              required
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="मोबाइल नंबर (10 अंक) *"
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            />
            <input
              value={rank}
              onChange={(e) => setRank(e.target.value)}
              placeholder="रैंक / बेल्ट नंबर"
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            />
            <input
              type="number"
              value={previousDue}
              onChange={(e) => setPreviousDue(e.target.value)}
              placeholder="पिछला बकाया (₹)"
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            />
            <button
              type="submit"
              className="py-2 px-4 bg-[#0f294a] hover:bg-[#163a66] text-white font-semibold rounded-lg text-sm flex items-center justify-center gap-1.5"
            >
              <UserPlus className="w-4 h-4" /> सदस्य जोड़ें
            </button>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                <th className="p-3">#</th>
                <th className="p-3">नाम</th>
                <th className="p-3">रैंक / बेल्ट नं.</th>
                <th className="p-3">मोबाइल नंबर</th>
                <th className="p-3 text-right">पिछला बकाया (₹)</th>
                {isManager && <th className="p-3 text-right">हटाएं</th>}
              </tr>
            </thead>
            <tbody>
              {members.map((m, idx) => (
                <tr key={m.id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="p-3 text-slate-500">{idx + 1}</td>
                  <td className="p-3 font-semibold text-slate-900">{m.name}</td>
                  <td className="p-3 text-slate-600">{m.rank || '-'}</td>
                  <td className="p-3 font-mono text-slate-700">{m.mobile}</td>
                  <td className="p-3 text-right font-semibold text-amber-700">
                    ₹{Number(m.previousDue || 0).toFixed(2)}
                  </td>
                  {isManager && (
                    <td className="p-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteMember(m.id)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
              {members.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-slate-500">
                    अभी कोई सदस्य नहीं जुड़ा है।
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
