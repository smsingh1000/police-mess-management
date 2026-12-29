import React, { useState } from 'react';
import { Shield, PlusCircle, LogIn, Building2, Users, ArrowRight } from 'lucide-react';

export default function MessOnboarding({
  user,
  myMesses,
  onSelectMess,
  onCreateMess,
  onJoinByCode,
  initialCode = '',
  loading,
}) {
  const [mode, setMode] = useState(initialCode ? 'join' : 'create');
  const [messName, setMessName] = useState('');
  const [stationCode, setStationCode] = useState('');
  const [managerName, setManagerName] = useState(user?.displayName || '');
  const [managerMobile, setManagerMobile] = useState('');
  const [upiId, setUpiId] = useState('');
  const [morningCutoff, setMorningCutoff] = useState('09:00');
  const [eveningCutoff, setEveningCutoff] = useState('17:00');

  const [joinCode, setJoinCode] = useState(initialCode);
  const [memberName, setMemberName] = useState(user?.displayName || '');
  const [memberMobile, setMemberMobile] = useState('');
  const [memberRank, setMemberRank] = useState('');

  const handleCreate = (e) => {
    e.preventDefault();
    onCreateMess({
      name: messName.trim(),
      stationCode: stationCode.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '') || `THANA-${Math.floor(1000 + Math.random() * 9000)}`,
      managerName: managerName.trim() || user?.displayName || 'मेस मैनेजर',
      managerMobile: managerMobile.trim(),
      upiId: upiId.trim(),
      morningCutoff,
      eveningCutoff,
    });
  };

  const handleJoin = (e) => {
    e.preventDefault();
    onJoinByCode({
      code: joinCode.trim().toUpperCase(),
      name: memberName.trim() || user?.displayName || 'सदस्य',
      mobile: memberMobile.trim(),
      rank: memberRank.trim(),
    });
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="bg-gradient-to-r from-[#0f294a] to-[#1e3a5f] text-white rounded-2xl p-6 md:p-8 shadow-lg mb-8">
        <div className="flex items-center gap-3 mb-3">
          <div className="p-3 bg-amber-500/20 border border-amber-400/40 rounded-xl">
            <Shield className="w-8 h-8 text-amber-400" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">पुलिस मेस मैनेजमेंट पोर्टल</h1>
            <p className="text-slate-200 text-sm md:text-base">
              हर थाने के लिए ऑनलाइन डाइट अटेंडेंस, राशन खर्च, ऑटो डाइट बिलिंग, UPI QR व WhatsApp सिस्टम
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6 text-xs md:text-sm">
          <div className="bg-white/10 rounded-lg p-3">सुबह/शाम + एक्स्ट्रा डाइट</div>
          <div className="bg-white/10 rounded-lg p-3">अटेंडेंस मैनेजमेंट स्टूडियो</div>
          <div className="bg-white/10 rounded-lg p-3">डायनामिक UPI QR व WhatsApp</div>
          <div className="bg-white/10 rounded-lg p-3">A4 PDF व Excel एक्सपोर्ट</div>
        </div>
      </div>

      {myMesses.length > 0 && (
        <div className="mb-8">
          <h2 className="text-lg font-bold text-slate-800 mb-3 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-[#0f294a]" />
            आपके जुड़े हुए थाने / मेस (Your Messes)
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            {myMesses.map((m) => (
              <button
                key={m.id}
                onClick={() => onSelectMess(m)}
                className="text-left bg-white border border-slate-200 hover:border-[#0f294a] rounded-xl p-4 shadow-sm transition flex items-center justify-between"
              >
                <div>
                  <div className="font-bold text-slate-900 text-lg">{m.name}</div>
                  <div className="text-xs text-slate-500 mt-1">
                    कोड: <span className="font-mono font-semibold text-[#0f294a]">{m.stationCode}</span> •{' '}
                    {m.ownerId === user?.uid ? (
                      <span className="text-amber-700 font-semibold">मेस मैनेजर (Admin)</span>
                    ) : (
                      <span className="text-emerald-700 font-semibold">सदस्य (Member)</span>
                    )}
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 text-slate-400" />
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="flex border-b border-slate-200">
          <button
            type="button"
            onClick={() => setMode('create')}
            className={`flex-1 py-4 px-4 font-semibold text-sm md:text-base flex items-center justify-center gap-2 transition ${
              mode === 'create'
                ? 'bg-[#0f294a] text-white'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            <PlusCircle className="w-5 h-5" />
            नया थाना मेस बनाएं (Mess Manager)
          </button>
          <button
            type="button"
            onClick={() => setMode('join')}
            className={`flex-1 py-4 px-4 font-semibold text-sm md:text-base flex items-center justify-center gap-2 transition ${
              mode === 'join'
                ? 'bg-[#0f294a] text-white'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Users className="w-5 h-5" />
            थाना कोड से जुड़ें (Member Sign Up)
          </button>
        </div>

        {mode === 'create' ? (
          <form onSubmit={handleCreate} className="p-6 space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  थाना / मेस का नाम *
                </label>
                <input
                  required
                  value={messName}
                  onChange={(e) => setMessName(e.target.value)}
                  placeholder="जैसे: थाना कोतवाली पुलिस मेस"
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#0f294a] outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  थाना कोड (Station Code) *
                </label>
                <input
                  required
                  value={stationCode}
                  onChange={(e) => setStationCode(e.target.value.toUpperCase())}
                  placeholder="जैसे: KOTWALI-01"
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg font-mono uppercase focus:ring-2 focus:ring-[#0f294a] outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  मेस मैनेजर का नाम *
                </label>
                <input
                  required
                  value={managerName}
                  onChange={(e) => setManagerName(e.target.value)}
                  placeholder="आपका नाम"
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#0f294a] outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  मैनेजर मोबाइल नंबर
                </label>
                <input
                  value={managerMobile}
                  onChange={(e) => setManagerMobile(e.target.value)}
                  placeholder="10 अंकों का मोबाइल नंबर"
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#0f294a] outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  UPI ID (पेमेंट QR के लिए)
                </label>
                <input
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="जैसे: mess@upi या 9876543210@ybl"
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#0f294a] outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">
                    सुबह कटऑफ समय
                  </label>
                  <input
                    type="time"
                    value={morningCutoff}
                    onChange={(e) => setMorningCutoff(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">
                    शाम कटऑफ समय
                  </label>
                  <input
                    type="time"
                    value={eveningCutoff}
                    onChange={(e) => setEveningCutoff(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full md:w-auto px-6 py-3 bg-[#0f294a] hover:bg-[#163a66] text-white font-semibold rounded-xl shadow flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <LogIn className="w-5 h-5" />
              {user ? 'मेस बनाएं और पोर्टल खोलें' : 'Google से साइन-इन कर मेस बनाएं'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleJoin} className="p-6 space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  थाना कोड (Station Code) *
                </label>
                <input
                  required
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="मेस मैनेजर से मिला कोड डालें (जैसे: KOTWALI-01)"
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg font-mono uppercase focus:ring-2 focus:ring-[#0f294a] outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  आपका पूरा नाम *
                </label>
                <input
                  required
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  placeholder="जैसे: राम कुमार शर्मा"
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#0f294a] outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  मोबाइल नंबर (WhatsApp) *
                </label>
                <input
                  required
                  value={memberMobile}
                  onChange={(e) => setMemberMobile(e.target.value)}
                  placeholder="10 अंकों का मोबाइल नंबर"
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#0f294a] outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  रैंक / बेल्ट नंबर (Rank / Belt No.)
                </label>
                <input
                  value={memberRank}
                  onChange={(e) => setMemberRank(e.target.value)}
                  placeholder="जैसे: CT-455 या HC-102"
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#0f294a] outline-none"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full md:w-auto px-6 py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded-xl shadow flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <LogIn className="w-5 h-5" />
              {user ? 'मेस में जुड़ें (Join Mess)' : 'Google से साइन-इन कर मेस में जुड़ें'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
