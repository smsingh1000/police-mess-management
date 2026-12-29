import React, { useState, useEffect, useMemo } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  collection,
  doc,
  query,
  where,
  onSnapshot,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  writeBatch,
} from 'firebase/firestore';
import {
  Shield,
  CalendarCheck,
  Receipt,
  IndianRupee,
  Users,
  PackageCheck,
  LogOut,
  LogIn,
  Building2,
  ExternalLink,
} from 'lucide-react';
import {
  auth,
  db,
  signInWithGoogle,
  logoutUser,
  handleFirestoreError,
  OperationType,
  getStandaloneUrl,
} from './firebase';
import MessOnboarding from './components/MessOnboarding';
import AttendanceTab from './components/AttendanceTab';
import ExpensesTab from './components/ExpensesTab';
import BillingTab from './components/BillingTab';
import MembersTab from './components/MembersTab';
import StockHandoverSettingsTab from './components/StockHandoverSettingsTab';

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState('');

  const [myMesses, setMyMesses] = useState([]);
  const [activeMess, setActiveMess] = useState(null);
  const [activeTab, setActiveTab] = useState('attendance');

  const [members, setMembers] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [shoppingItems, setShoppingItems] = useState([]);
  const [stockItems, setStockItems] = useState([]);
  const [payments, setPayments] = useState([]);
  const [handovers, setHandovers] = useState([]);

  const urlParams = new URLSearchParams(window.location.search);
  const initialCode = urlParams.get('code') || '';
  const isEmbedded = window.self !== window.top;

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Load messes owned by user or where user is a member
  useEffect(() => {
    if (!user) {
      setMyMesses([]);
      setActiveMess(null);
      return;
    }

    let unsubOwned = null;
    let unsubMember = null;
    const ownedMap = new Map();
    const memberMessIds = new Set();

    const syncCombined = async () => {
      const list = Array.from(ownedMap.values());
      for (const mId of memberMessIds) {
        if (!ownedMap.has(mId)) {
          try {
            const { getDoc } = await import('firebase/firestore');
            const d = await getDoc(doc(db, 'messes', mId));
            if (d.exists()) list.push({ id: d.id, ...d.data() });
          } catch (err) {
            console.error(err);
          }
        }
      }
      setMyMesses(list);
      if (activeMess) {
        const updated = list.find((m) => m.id === activeMess.id);
        if (updated) setActiveMess(updated);
      }
    };

    unsubOwned = onSnapshot(
      query(collection(db, 'messes'), where('ownerId', '==', user.uid)),
      (snap) => {
        ownedMap.clear();
        snap.forEach((d) => ownedMap.set(d.id, { id: d.id, ...d.data() }));
        syncCombined();
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'messes')
    );

    unsubMember = onSnapshot(
      query(collection(db, 'members'), where('userId', '==', user.uid)),
      (snap) => {
        memberMessIds.clear();
        snap.forEach((d) => memberMessIds.add(d.data().messId));
        syncCombined();
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'members')
    );

    return () => {
      unsubOwned?.();
      unsubMember?.();
    };
  }, [user]);

  // Subscribe to activeMess collections only when authenticated & activeMess selected
  useEffect(() => {
    if (!user || !activeMess) {
      setMembers([]);
      setAttendance([]);
      setExpenses([]);
      setShoppingItems([]);
      setStockItems([]);
      setPayments([]);
      setHandovers([]);
      return;
    }

    const mId = activeMess.id;
    const isOwner = activeMess.ownerId === user.uid;
    const unsubs = [
      onSnapshot(
        isOwner
          ? query(
              collection(db, 'members'),
              where('messId', '==', mId),
              where('ownerId', '==', user.uid)
            )
          : query(
              collection(db, 'members'),
              where('messId', '==', mId),
              where('userId', '==', user.uid)
            ),
        (s) => setMembers(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
        (err) => handleFirestoreError(err, OperationType.LIST, 'members')
      ),
      onSnapshot(
        isOwner
          ? query(
              collection(db, 'attendance'),
              where('messId', '==', mId),
              where('ownerId', '==', user.uid)
            )
          : query(
              collection(db, 'attendance'),
              where('messId', '==', mId),
              where('userId', '==', user.uid)
            ),
        (s) => setAttendance(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
        (err) => handleFirestoreError(err, OperationType.LIST, 'attendance')
      ),
      onSnapshot(
        query(collection(db, 'expenses'), where('messId', '==', mId)),
        (s) => setExpenses(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
        (err) => handleFirestoreError(err, OperationType.LIST, 'expenses')
      ),
      onSnapshot(
        query(collection(db, 'shoppingItems'), where('messId', '==', mId)),
        (s) => setShoppingItems(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
        (err) => handleFirestoreError(err, OperationType.LIST, 'shoppingItems')
      ),
      onSnapshot(
        query(collection(db, 'stockItems'), where('messId', '==', mId)),
        (s) => setStockItems(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
        (err) => handleFirestoreError(err, OperationType.LIST, 'stockItems')
      ),
      onSnapshot(
        isOwner
          ? query(
              collection(db, 'payments'),
              where('messId', '==', mId),
              where('ownerId', '==', user.uid)
            )
          : query(
              collection(db, 'payments'),
              where('messId', '==', mId),
              where('userId', '==', user.uid)
            ),
        (s) => setPayments(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
        (err) => handleFirestoreError(err, OperationType.LIST, 'payments')
      ),
      onSnapshot(
        query(collection(db, 'handovers'), where('messId', '==', mId)),
        (s) => setHandovers(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
        (err) => handleFirestoreError(err, OperationType.LIST, 'handovers')
      ),
    ];

    return () => unsubs.forEach((u) => u());
  }, [user, activeMess?.id]);

  const ensureAuth = async () => {
    if (auth.currentUser) return auth.currentUser;
    try {
      setAuthError('');
      const res = await signInWithGoogle();
      return res?.user || auth.currentUser;
    } catch (err) {
      setAuthError(err?.code || err?.message || 'Sign-in failed');
      return null;
    }
  };

  const handleCreateMess = async (form) => {
    setLoading(true);
    try {
      const u = await ensureAuth();
      if (!u) return;
      const messRef = doc(collection(db, 'messes'));
      const messData = {
        ...form,
        payeeName: form.name,
        staticQrDataUrl: '',
        cashBalance: 0,
        ownerId: u.uid,
        createdAt: new Date().toISOString(),
      };
      await setDoc(messRef, messData);
      await setDoc(doc(db, 'messCodes', form.stationCode), {
        messId: messRef.id,
        name: form.name,
        stationCode: form.stationCode,
        ownerId: u.uid,
      });
      await setDoc(doc(db, 'members', `${messRef.id}_${u.uid}`), {
        messId: messRef.id,
        ownerId: u.uid,
        userId: u.uid,
        name: form.managerName || u.displayName || 'मेस मैनेजर',
        mobile: form.managerMobile || '0000000000',
        rank: 'Mess Manager',
        previousDue: 0,
        isActive: true,
        createdAt: new Date().toISOString(),
      });
      setActiveMess({ id: messRef.id, ...messData });
      showToast('नया थाना मेस सफलतापूर्वक बन गया!');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'messes');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinByCode = async ({ code, name, mobile, rank }) => {
    setLoading(true);
    try {
      const u = await ensureAuth();
      if (!u) return;
      const { getDoc } = await import('firebase/firestore');
      const codeSnap = await getDoc(doc(db, 'messCodes', code));
      if (!codeSnap.exists()) {
        alert(`थाना कोड "${code}" नहीं मिला। कृपया सही कोड जांचें।`);
        return;
      }
      const { messId } = codeSnap.data();
      const memberRef = doc(db, 'members', `${messId}_${u.uid}`);
      const existingMember = await getDoc(memberRef);
      if (!existingMember.exists()) {
        await setDoc(memberRef, {
          messId,
          ownerId: codeSnap.data().ownerId,
          userId: u.uid,
          name,
          mobile: mobile.replace(/\D/g, '').slice(-10) || '0000000000',
          rank,
          previousDue: 0,
          isActive: true,
          createdAt: new Date().toISOString(),
        });
      }
      const messDoc = await getDoc(doc(db, 'messes', messId));
      const messData = { id: messDoc.id, ...messDoc.data() };
      setActiveMess(messData);
      showToast(`${messData.name} में आपका स्वागत है!`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'members');
    } finally {
      setLoading(false);
    }
  };

  const isManager = Boolean(activeMess && user && activeMess.ownerId === user.uid);
  const currentMember = useMemo(() => {
    if (!user) return null;
    return members.find((m) => m.userId === user.uid) || null;
  }, [members, user]);

  // CRUD handlers
  const handleSaveAttendance = async ({ member, date, morning, evening, extra }) => {
    try {
      const attId = `${activeMess.id}_${member.id}_${date}`;
      await setDoc(doc(db, 'attendance', attId), {
        messId: activeMess.id,
        ownerId: activeMess.ownerId,
        memberId: member.id,
        memberName: member.name,
        userId: member.userId || '',
        date,
        morning: Boolean(morning),
        evening: Boolean(evening),
        extra: Number(extra || 0),
        updatedBy: user.uid,
        updatedAt: new Date().toISOString(),
      });
      showToast('अटेंडेंस सेव हो गई!');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'attendance');
    }
  };

  const handleDeleteAttendance = async (attId) => {
    try {
      await deleteDoc(doc(db, 'attendance', attId));
      showToast('अटेंडेंस हटा दी गई।');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'attendance');
    }
  };

  const handleBulkAttendance = async (date, mealField, val) => {
    try {
      const batch = writeBatch(db);
      members.forEach((m) => {
        const attId = `${activeMess.id}_${m.id}_${date}`;
        const existing = attendance.find((a) => a.id === attId);
        batch.set(doc(db, 'attendance', attId), {
          messId: activeMess.id,
          ownerId: activeMess.ownerId,
          memberId: m.id,
          memberName: m.name,
          userId: m.userId || '',
          date,
          morning: mealField === 'morning' ? val : existing?.morning || false,
          evening: mealField === 'evening' ? val : existing?.evening || false,
          extra: existing?.extra || 0,
          updatedBy: user.uid,
          updatedAt: new Date().toISOString(),
        });
      });
      await batch.commit();
      showToast('सभी सदस्यों की अटेंडेंस अपडेट हो गई!');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'attendance');
    }
  };

  const handleAddExpense = async (exp) => {
    try {
      await addDoc(collection(db, 'expenses'), {
        ...exp,
        messId: activeMess.id,
        ownerId: activeMess.ownerId,
        createdAt: new Date().toISOString(),
      });
      showToast('खर्च दर्ज हो गया!');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'expenses');
    }
  };

  const handleDeleteExpense = async (id) => {
    try {
      await deleteDoc(doc(db, 'expenses', id));
      showToast('खर्च हटा दिया गया।');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'expenses');
    }
  };

  const handleAddShoppingItem = async (item) => {
    try {
      await addDoc(collection(db, 'shoppingItems'), {
        ...item,
        messId: activeMess.id,
        ownerId: activeMess.ownerId,
        status: 'needed',
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'shoppingItems');
    }
  };

  const handleToggleShoppingItem = async (item) => {
    try {
      await updateDoc(doc(db, 'shoppingItems', item.id), {
        status: item.status === 'purchased' ? 'needed' : 'purchased',
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'shoppingItems');
    }
  };

  const handleDeleteShoppingItem = async (id) => {
    try {
      await deleteDoc(doc(db, 'shoppingItems', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'shoppingItems');
    }
  };

  const handleTogglePaymentStatus = async ({
    payId,
    member,
    periodFrom,
    periodTo,
    dietsCount,
    perDietRate,
    currentAmount,
    previousDue,
    totalAmount,
    nextStatus,
  }) => {
    try {
      const existing = payments.find((p) => p.id === payId);
      await setDoc(doc(db, 'payments', payId), {
        messId: activeMess.id,
        ownerId: activeMess.ownerId,
        memberId: member.id,
        memberName: member.name,
        userId: member.userId || '',
        periodFrom,
        periodTo,
        dietsCount,
        perDietRate,
        currentAmount,
        previousDue,
        totalAmount,
        status: nextStatus,
        paidAt: nextStatus === 'paid' ? new Date().toISOString() : '',
        createdAt: existing?.createdAt || new Date().toISOString(),
      });
      showToast(nextStatus === 'paid' ? 'भुगतान दर्ज हो गया!' : 'स्थिति बकाया की गई।');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'payments');
    }
  };

  const handleCarryForwardUnpaid = async (rows) => {
    if (!window.confirm('क्या आप सभी बकाया (Pending) सदस्यों की राशि उनके अगले माह के "पिछला बकाया" में जोड़ना चाहते हैं?')) {
      return;
    }
    try {
      const batch = writeBatch(db);
      rows.forEach((r) => {
        const nextDue = r.status === 'paid' ? 0 : Number(r.totalAmount.toFixed(2));
        batch.update(doc(db, 'members', r.member.id), { previousDue: nextDue });
      });
      await batch.commit();
      showToast('सभी बकाया राशि अगले माह के खाते में जुड़ गई!');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'members');
    }
  };

  const handleAddMember = async (m) => {
    try {
      await addDoc(collection(db, 'members'), {
        ...m,
        messId: activeMess.id,
        ownerId: activeMess.ownerId,
        userId: '',
        isActive: true,
        createdAt: new Date().toISOString(),
      });
      showToast('सदस्य जुड़ गया!');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'members');
    }
  };

  const handleImportMembers = async (parsed) => {
    try {
      const batch = writeBatch(db);
      parsed.forEach((m) => {
        const ref = doc(collection(db, 'members'));
        batch.set(ref, {
          ...m,
          messId: activeMess.id,
          ownerId: activeMess.ownerId,
          userId: '',
          isActive: true,
          createdAt: new Date().toISOString(),
        });
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'members');
    }
  };

  const handleDeleteMember = async (id) => {
    if (!window.confirm('क्या आप इस सदस्य को हटाना चाहते हैं?')) return;
    try {
      await deleteDoc(doc(db, 'members', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'members');
    }
  };

  const handleAddStockItem = async (st) => {
    try {
      await addDoc(collection(db, 'stockItems'), {
        ...st,
        messId: activeMess.id,
        ownerId: activeMess.ownerId,
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'stockItems');
    }
  };

  const handleDeleteStockItem = async (id) => {
    try {
      await deleteDoc(doc(db, 'stockItems', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'stockItems');
    }
  };

  const handleSaveHandover = async (ho) => {
    try {
      await addDoc(collection(db, 'handovers'), {
        ...ho,
        messId: activeMess.id,
        ownerId: activeMess.ownerId,
        createdAt: new Date().toISOString(),
      });
      showToast('हैंडओवर रिपोर्ट सेव हो गई!');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'handovers');
    }
  };

  const handleUpdateMessSettings = async (updates) => {
    try {
      await updateDoc(doc(db, 'messes', activeMess.id), updates);
      showToast('मेस सेटिंग्स सेव हो गई!');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'messes');
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-600">
        पोर्टल लोड हो रहा है...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Navbar */}
      <header className="bg-[#0f294a] text-white shadow-md no-print sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Shield className="w-7 h-7 text-amber-400" />
            <div>
              <div className="font-bold text-base md:text-lg leading-tight">
                {activeMess ? activeMess.name : 'पुलिस मेस मैनेजमेंट पोर्टल'}
              </div>
              {activeMess && (
                <div className="text-[11px] text-slate-300">
                  कोड: <span className="font-mono text-amber-300">{activeMess.stationCode}</span> •{' '}
                  {isManager ? 'मेस मैनेजर (Admin)' : 'सदस्य (Member)'}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeMess && (
              <button
                type="button"
                onClick={() => setActiveMess(null)}
                className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-semibold flex items-center gap-1.5"
              >
                <Building2 className="w-4 h-4" /> थाना बदलें
              </button>
            )}
            {user ? (
              <button
                type="button"
                onClick={logoutUser}
                className="px-3 py-1.5 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/30 rounded-lg text-xs font-semibold flex items-center gap-1.5"
              >
                <LogOut className="w-4 h-4" /> लॉगआउट
              </button>
            ) : (
              <button
                type="button"
                onClick={ensureAuth}
                className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-lg text-xs font-semibold flex items-center gap-1.5"
              >
                <LogIn className="w-4 h-4" /> Google से साइन-इन
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Embedded preview / popup blocked fallback */}
      {(isEmbedded || authError) && !user && (
        <div className="max-w-5xl mx-auto px-4 pt-4 w-full">
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-sm text-amber-900">
            <span>
              {authError
                ? `साइन-इन त्रुटि (${authError})। कृपया नए ब्राउज़र टैब में खोलकर साइन-इन करें:`
                : 'एम्बेडेड प्रीव्यू में साइन-इन के लिए नए टैब में खोलें:'}
            </span>
            <a
              href={getStandaloneUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 bg-[#0f294a] text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1"
            >
              Open in Browser to Sign In <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-lg text-sm font-semibold">
          {toast}
        </div>
      )}

      {!activeMess ? (
        <MessOnboarding
          user={user}
          myMesses={myMesses}
          onSelectMess={(m) => setActiveMess(m)}
          onCreateMess={handleCreateMess}
          onJoinByCode={handleJoinByCode}
          initialCode={initialCode}
          loading={loading}
        />
      ) : (
        <main className="max-w-7xl mx-auto px-4 py-6 w-full flex-1">
          {/* Navigation Tabs */}
          <div className="flex overflow-x-auto gap-2 pb-4 mb-4 border-b border-slate-200 no-print">
            {[
              { id: 'attendance', label: 'अटेंडेंस व स्टूडियो', icon: CalendarCheck },
              { id: 'expenses', label: 'राशन व खर्च', icon: Receipt },
              { id: 'billing', label: 'डाइट बिलिंग, QR व WhatsApp', icon: IndianRupee },
              { id: 'members', label: 'सदस्य व Excel', icon: Users },
              { id: 'stock', label: 'स्टॉक, हैंडओवर व सेटिंग्स', icon: PackageCheck },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap flex items-center gap-2 transition ${
                    activeTab === t.id
                      ? 'bg-[#0f294a] text-white shadow-sm'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {t.label}
                </button>
              );
            })}
          </div>

          {activeTab === 'attendance' && (
            <AttendanceTab
              mess={activeMess}
              isManager={isManager}
              currentMember={currentMember}
              members={members}
              attendance={attendance}
              onSaveAttendance={handleSaveAttendance}
              onDeleteAttendance={handleDeleteAttendance}
              onBulkAttendance={handleBulkAttendance}
            />
          )}

          {activeTab === 'expenses' && (
            <ExpensesTab
              mess={activeMess}
              isManager={isManager}
              expenses={expenses}
              shoppingItems={shoppingItems}
              onAddExpense={handleAddExpense}
              onDeleteExpense={handleDeleteExpense}
              onAddShoppingItem={handleAddShoppingItem}
              onToggleShoppingItem={handleToggleShoppingItem}
              onDeleteShoppingItem={handleDeleteShoppingItem}
            />
          )}

          {activeTab === 'billing' && (
            <BillingTab
              mess={activeMess}
              isManager={isManager}
              currentMember={currentMember}
              members={members}
              attendance={attendance}
              expenses={expenses}
              payments={payments}
              onTogglePaymentStatus={handleTogglePaymentStatus}
              onCarryForwardUnpaid={handleCarryForwardUnpaid}
            />
          )}

          {activeTab === 'members' && (
            <MembersTab
              mess={activeMess}
              isManager={isManager}
              members={members}
              onAddMember={handleAddMember}
              onImportMembers={handleImportMembers}
              onDeleteMember={handleDeleteMember}
            />
          )}

          {activeTab === 'stock' && (
            <StockHandoverSettingsTab
              mess={activeMess}
              isManager={isManager}
              stockItems={stockItems}
              handovers={handovers}
              onAddStockItem={handleAddStockItem}
              onDeleteStockItem={handleDeleteStockItem}
              onSaveHandover={handleSaveHandover}
              onUpdateMessSettings={handleUpdateMessSettings}
            />
          )}
        </main>
      )}
    </div>
  );
}
