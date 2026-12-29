import React, { useState, useMemo } from 'react';
import {
  Sun,
  Moon,
  Plus,
  Minus,
  Lock,
  CheckCircle2,
  Trash2,
  Download,
  FileText,
  Calendar,
  Search,
} from 'lucide-react';
import {
  getLocalDateStr,
  isPastDate,
  isMealLockedForMember,
  formatDateHindi,
} from '../utils/dateHelpers';
import { exportToExcel, exportA4Pdf } from '../utils/exportHelpers';

export default function AttendanceTab({
  mess,
  isManager,
  currentMember,
  members,
  attendance,
  onSaveAttendance,
  onDeleteAttendance,
  onBulkAttendance,
}) {
  const today = getLocalDateStr(0);
  const tomorrow = getLocalDateStr(1);
  const dayAfter = getLocalDateStr(2);

  const [selfDate, setSelfDate] = useState(today);
  const [studioDate, setStudioDate] = useState(today);
  const [search, setSearch] = useState('');

  // Find current member's attendance record for selfDate
  const selfRecord = useMemo(() => {
    if (!currentMember) return null;
    return attendance.find(
      (a) => a.memberId === currentMember.id && a.date === selfDate
    );
  }, [attendance, currentMember, selfDate]);

  const [selfMorning, setSelfMorning] = useState(false);
  const [selfEvening, setSelfEvening] = useState(false);
  const [selfExtra, setSelfExtra] = useState(0);

  // Sync local state when selfDate or selfRecord changes
  React.useEffect(() => {
    setSelfMorning(selfRecord?.morning ?? false);
    setSelfEvening(selfRecord?.evening ?? false);
    setSelfExtra(selfRecord?.extra ?? 0);
  }, [selfRecord, selfDate]);

  const pastLocked = isPastDate(selfDate);
  const morningLocked = isMealLockedForMember(
    selfDate,
    'morning',
    mess.morningCutoff,
    mess.eveningCutoff
  );
  const eveningLocked = isMealLockedForMember(
    selfDate,
    'evening',
    mess.morningCutoff,
    mess.eveningCutoff
  );

  const studioRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members
      .filter(
        (m) =>
          !q ||
          m.name.toLowerCase().includes(q) ||
          (m.mobile || '').includes(q) ||
          (m.rank || '').toLowerCase().includes(q)
      )
      .map((m) => {
        const rec = attendance.find(
          (a) => a.memberId === m.id && a.date === studioDate
        );
        return {
          member: m,
          record: rec || null,
          morning: rec?.morning || false,
          evening: rec?.evening || false,
          extra: rec?.extra || 0,
        };
      });
  }, [members, attendance, studioDate, search]);

  const studioSummary = useMemo(() => {
    let mCount = 0;
    let eCount = 0;
    let exCount = 0;
    studioRows.forEach((r) => {
      if (r.morning) mCount += 1;
      if (r.evening) eCount += 1;
      exCount += Number(r.extra || 0);
    });
    return { mCount, eCount, exCount, totalDiets: mCount + eCount + exCount };
  }, [studioRows]);

  const handleSelfSubmit = () => {
    if (!currentMember || pastLocked) return;
    onSaveAttendance({
      member: currentMember,
      date: selfDate,
      morning: morningLocked ? (selfRecord?.morning ?? false) : selfMorning,
      evening: eveningLocked ? (selfRecord?.evening ?? false) : selfEvening,
      extra: selfExtra,
    });
  };

  const handleExportExcel = () => {
    const rows = studioRows.map((r, i) => ({
      'क्र.': i + 1,
      'दिनांक': formatDateHindi(studioDate),
      'नाम': r.member.name,
      'रैंक/बेल्ट': r.member.rank || '-',
      'मोबाइल': r.member.mobile,
      'सुबह': r.morning ? 'हाँ (1)' : 'नहीं (0)',
      'शाम': r.evening ? 'हाँ (1)' : 'नहीं (0)',
      'एक्स्ट्रा डाइट': r.extra,
      'कुल डाइट': (r.morning ? 1 : 0) + (r.evening ? 1 : 0) + r.extra,
    }));
    exportToExcel(rows, 'Attendance', `attendance_${studioDate}`);
  };

  const handleExportPdf = () => {
    exportA4Pdf({
      title: `${mess.name} - Attendance Register`,
      subtitle: `Station Code: ${mess.stationCode} | Date: ${formatDateHindi(studioDate)}`,
      metaLines: [
        `Morning: ${studioSummary.mCount} | Evening: ${studioSummary.eCount} | Extra: ${studioSummary.exCount} | Total Diets: ${studioSummary.totalDiets}`,
      ],
      columns: ['#', 'Name', 'Rank', 'Mobile', 'Morning', 'Evening', 'Extra', 'Total'],
      rows: studioRows.map((r, i) => [
        i + 1,
        r.member.name,
        r.member.rank || '-',
        r.member.mobile,
        r.morning ? 'Yes' : 'No',
        r.evening ? 'Yes' : 'No',
        r.extra,
        (r.morning ? 1 : 0) + (r.evening ? 1 : 0) + r.extra,
      ]),
      fileName: `attendance_${studioDate}`,
      footerNote: 'Mess Manager Signature: ______________________',
    });
  };

  return (
    <div className="space-y-6">
      {/* Self Attendance Card */}
      {currentMember && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                मेरी ऑनलाइन अटेंडेंस (Self Attendance)
              </h2>
              <p className="text-xs text-slate-500">
                सुबह कटऑफ: <span className="font-semibold">{mess.morningCutoff}</span> • शाम कटऑफ:{' '}
                <span className="font-semibold">{mess.eveningCutoff}</span> • पुराना अटेंडेंस बदला या हटाया नहीं जा सकता
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { label: 'आज', val: today },
                { label: 'कल', val: tomorrow },
                { label: 'परसों', val: dayAfter },
              ].map((d) => (
                <button
                  key={d.val}
                  type="button"
                  onClick={() => setSelfDate(d.val)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-semibold border transition ${
                    selfDate === d.val
                      ? 'bg-[#0f294a] text-white border-[#0f294a]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {d.label} ({formatDateHindi(d.val)})
                </button>
              ))}
              <input
                type="date"
                value={selfDate}
                onChange={(e) => setSelfDate(e.target.value)}
                className="px-3 py-1.5 rounded-lg text-sm border border-slate-300"
              />
            </div>
          </div>

          {pastLocked && (
            <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-sm flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0" />
              पिछली तारीख ({formatDateHindi(selfDate)}) का अटेंडेंस लॉक है। इसे बदला या हटाया नहीं जा सकता।
            </div>
          )}

          <div className="grid sm:grid-cols-3 gap-4">
            <button
              type="button"
              disabled={morningLocked}
              onClick={() => setSelfMorning((v) => !v)}
              className={`p-4 rounded-xl border-2 text-left transition flex items-center justify-between ${
                selfMorning
                  ? 'border-amber-500 bg-amber-50 text-amber-950'
                  : 'border-slate-200 bg-slate-50 text-slate-700'
              } ${morningLocked ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <div className="flex items-center gap-3">
                <Sun className="w-6 h-6 text-amber-600" />
                <div>
                  <div className="font-bold">सुबह का खाना</div>
                  <div className="text-xs text-slate-500">
                    {morningLocked ? 'समय समाप्त (Locked)' : selfMorning ? 'हाज़िर (1 डाइट)' : 'चुनें'}
                  </div>
                </div>
              </div>
              {morningLocked ? (
                <Lock className="w-5 h-5 text-slate-400" />
              ) : (
                <CheckCircle2
                  className={`w-6 h-6 ${selfMorning ? 'text-amber-600' : 'text-slate-300'}`}
                />
              )}
            </button>

            <button
              type="button"
              disabled={eveningLocked}
              onClick={() => setSelfEvening((v) => !v)}
              className={`p-4 rounded-xl border-2 text-left transition flex items-center justify-between ${
                selfEvening
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-950'
                  : 'border-slate-200 bg-slate-50 text-slate-700'
              } ${eveningLocked ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <div className="flex items-center gap-3">
                <Moon className="w-6 h-6 text-indigo-600" />
                <div>
                  <div className="font-bold">शाम का खाना</div>
                  <div className="text-xs text-slate-500">
                    {eveningLocked ? 'समय समाप्त (Locked)' : selfEvening ? 'हाज़िर (1 डाइट)' : 'चुनें'}
                  </div>
                </div>
              </div>
              {eveningLocked ? (
                <Lock className="w-5 h-5 text-slate-400" />
              ) : (
                <CheckCircle2
                  className={`w-6 h-6 ${selfEvening ? 'text-indigo-600' : 'text-slate-300'}`}
                />
              )}
            </button>

            <div className="p-4 rounded-xl border-2 border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <div className="font-bold text-slate-800">एक्स्ट्रा डाइट</div>
                <div className="text-xs text-slate-500">अतिथि / 1 पर्सन एक्स्ट्रा</div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pastLocked || (morningLocked && eveningLocked)}
                  onClick={() => setSelfExtra((v) => Math.max(0, v - 1))}
                  className="p-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-50"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-8 text-center font-bold text-lg">{selfExtra}</span>
                <button
                  type="button"
                  disabled={pastLocked || (morningLocked && eveningLocked)}
                  onClick={() => setSelfExtra((v) => Math.min(10, v + 1))}
                  className="p-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {!pastLocked && !(morningLocked && eveningLocked) && (
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={handleSelfSubmit}
                className="px-6 py-2.5 bg-[#0f294a] hover:bg-[#163a66] text-white font-semibold rounded-xl shadow"
              >
                अटेंडेंस सेव करें (Save Attendance)
              </button>
            </div>
          )}
        </div>
      )}

      {/* Attendance Management Studio (Manager Only) */}
      {isManager && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                अटेंडेंस मैनेजमेंट स्टूडियो (Mess Manager Studio)
              </h2>
              <p className="text-xs text-slate-500">
                किसी भी तारीख की अटेंडेंस जोड़ें, सुधारें या हटाएं (पुराना, आज या आने वाला दिन)
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 bg-slate-100 px-3 py-1.5 rounded-lg">
                <Calendar className="w-4 h-4 text-slate-600" />
                <input
                  type="date"
                  value={studioDate}
                  onChange={(e) => setStudioDate(e.target.value)}
                  className="bg-transparent text-sm font-semibold outline-none"
                />
              </div>
              <button
                type="button"
                onClick={handleExportExcel}
                className="px-3 py-2 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-sm font-semibold flex items-center gap-1.5 hover:bg-emerald-100"
              >
                <Download className="w-4 h-4" /> Excel
              </button>
              <button
                type="button"
                onClick={handleExportPdf}
                className="px-3 py-2 bg-rose-50 text-rose-700 border border-rose-200 rounded-lg text-sm font-semibold flex items-center gap-1.5 hover:bg-rose-100"
              >
                <FileText className="w-4 h-4" /> A4 PDF
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
              <div className="text-xs text-amber-800">सुबह (Morning)</div>
              <div className="text-2xl font-bold text-amber-900">{studioSummary.mCount}</div>
            </div>
            <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-3">
              <div className="text-xs text-indigo-800">शाम (Evening)</div>
              <div className="text-2xl font-bold text-indigo-900">{studioSummary.eCount}</div>
            </div>
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
              <div className="text-xs text-emerald-800">एक्स्ट्रा डाइट</div>
              <div className="text-2xl font-bold text-emerald-900">{studioSummary.exCount}</div>
            </div>
            <div className="bg-slate-900 text-white rounded-xl p-3">
              <div className="text-xs text-slate-300">कुल डाइट ({formatDateHindi(studioDate)})</div>
              <div className="text-2xl font-bold">{studioSummary.totalDiets}</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="नाम, रैंक या मोबाइल से खोजें..."
                className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onBulkAttendance(studioDate, 'morning', true)}
                className="px-3 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-lg"
              >
                सभी सुबह हाज़िर
              </button>
              <button
                type="button"
                onClick={() => onBulkAttendance(studioDate, 'evening', true)}
                className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg"
              >
                सभी शाम हाज़िर
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                  <th className="p-3">#</th>
                  <th className="p-3">सदस्य का नाम</th>
                  <th className="p-3">सुबह (Morning)</th>
                  <th className="p-3">शाम (Evening)</th>
                  <th className="p-3">एक्स्ट्रा डाइट</th>
                  <th className="p-3">कुल</th>
                  <th className="p-3 text-right">हटाएं</th>
                </tr>
              </thead>
              <tbody>
                {studioRows.map((r, idx) => {
                  const total = (r.morning ? 1 : 0) + (r.evening ? 1 : 0) + r.extra;
                  return (
                    <tr key={r.member.id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="p-3 text-slate-500">{idx + 1}</td>
                      <td className="p-3">
                        <div className="font-semibold text-slate-900">{r.member.name}</div>
                        <div className="text-xs text-slate-500">
                          {r.member.rank || 'Member'} • {r.member.mobile}
                        </div>
                      </td>
                      <td className="p-3">
                        <button
                          type="button"
                          onClick={() =>
                            onSaveAttendance({
                              member: r.member,
                              date: studioDate,
                              morning: !r.morning,
                              evening: r.evening,
                              extra: r.extra,
                            })
                          }
                          className={`px-3 py-1.5 rounded-lg font-semibold text-xs ${
                            r.morning
                              ? 'bg-amber-100 text-amber-900 border border-amber-300'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {r.morning ? 'हाँ (1)' : 'नहीं (0)'}
                        </button>
                      </td>
                      <td className="p-3">
                        <button
                          type="button"
                          onClick={() =>
                            onSaveAttendance({
                              member: r.member,
                              date: studioDate,
                              morning: r.morning,
                              evening: !r.evening,
                              extra: r.extra,
                            })
                          }
                          className={`px-3 py-1.5 rounded-lg font-semibold text-xs ${
                            r.evening
                              ? 'bg-indigo-100 text-indigo-900 border border-indigo-300'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {r.evening ? 'हाँ (1)' : 'नहीं (0)'}
                        </button>
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              onSaveAttendance({
                                member: r.member,
                                date: studioDate,
                                morning: r.morning,
                                evening: r.evening,
                                extra: Math.max(0, r.extra - 1),
                              })
                            }
                            className="p-1 rounded bg-slate-100 hover:bg-slate-200"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-6 text-center font-bold">{r.extra}</span>
                          <button
                            type="button"
                            onClick={() =>
                              onSaveAttendance({
                                member: r.member,
                                date: studioDate,
                                morning: r.morning,
                                evening: r.evening,
                                extra: r.extra + 1,
                              })
                            }
                            className="p-1 rounded bg-slate-100 hover:bg-slate-200"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                      <td className="p-3 font-bold text-[#0f294a]">{total}</td>
                      <td className="p-3 text-right">
                        {r.record && (
                          <button
                            type="button"
                            onClick={() => onDeleteAttendance(r.record.id)}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                            title="अटेंडेंस हटाएं"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {studioRows.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-6 text-center text-slate-500">
                      कोई सदस्य नहीं मिला। पहले "सदस्य व Excel" टैब में सदस्य जोड़ें।
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
