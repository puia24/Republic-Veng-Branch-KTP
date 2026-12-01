import React, { useState } from 'react';
import { signInWithPopup, signOut } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  Check,
  Edit3,
  Loader2,
  LogIn,
  LogOut,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  auth,
  buildFirestoreErrorInfo,
  db,
  googleProvider,
  OperationType,
} from '../lib/firebase';
import { useKtpData } from '../context/KtpDataContext';
import {
  ExtraChanvoItem,
  formatDisplayDate,
  GroupNewsDoc,
  HruaituDoc,
  HruaituSection,
  KTP_GROUPS,
  normalizeExtraChanvos,
  normalizeGroupName,
  normalizeHruaituSection,
  NoticeDoc,
  NunTuihalteTanDoc,
  ProgramCategory,
  ProgramDoc,
  SUPER_ADMIN_EMAIL,
} from '../types/ktp';
import { PhotoAttachmentField } from '../components/PhotoAttachmentField';

type AdminSection =
  | 'notices'
  | 'group_news'
  | 'programs'
  | 'hruaitute'
  | 'nun_tuihalte_tan'
  | 'authorized_admins';

const ADMIN_TABS: { key: AdminSection; label: string }[] = [
  { key: 'notices', label: 'Branch Thu Thar' },
  { key: 'group_news', label: 'Group News' },
  { key: 'programs', label: 'Inkhawm Hun Ruat' },
  { key: 'hruaitute', label: 'Hruaitute' },
  { key: 'nun_tuihalte_tan', label: 'Nun tuihalte tan' },
  { key: 'authorized_admins', label: 'Authorized Admins' },
];

export const AdminPanelView: React.FC = () => {
  const {
    user,
    authReady,
    isAuthorizedAdmin,
    isSuperAdmin,
    notices,
    groupNews,
    programs,
    hruaitute,
    nunTuihalteTan,
    authorizedAdmins,
  } = useKtpData();

  const [activeTab, setActiveTab] = useState<AdminSection>('notices');
  const [authLoading, setAuthLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Notice Form State
  const [editingNoticeId, setEditingNoticeId] = useState<string | null>(null);
  const [noticeForm, setNoticeForm] = useState({
    title: '',
    date: '',
    description: '',
    photoUrl: '',
  });
  const [showNoticeForm, setShowNoticeForm] = useState(false);

  // Group News Form State
  const [editingGroupNewsId, setEditingGroupNewsId] = useState<string | null>(null);
  const [groupNewsForm, setGroupNewsForm] = useState({
    groupName: 'Petera Group' as string,
    title: '',
    date: '',
    description: '',
    photoUrl: '',
  });
  const [showGroupNewsForm, setShowGroupNewsForm] = useState(false);

  // Program Form State
  const [editingProgramId, setEditingProgramId] = useState<string | null>(null);
  const [programForm, setProgramForm] = useState({
    title: '',
    category: 'Inkhawm' as ProgramCategory,
    date: '',
    time: '',
    venue: '',
    hruaitu: '',
    tantu: '',
    speakerRole: 'Thusawitu',
    thusawitu: '',
    thupui: '',
    miHlatePualaTawngtai: '',
    bibleChhiarRualHruaitu: '',
    specialItem: '',
    extraChanvos: [] as ExtraChanvoItem[],
    notePawimawh: '',
    featured: false,
    sortOrder: 1,
  });
  const [showProgramForm, setShowProgramForm] = useState(false);

  // Hruaitute Form State
  const [editingLeaderId, setEditingLeaderId] = useState<string | null>(null);
  const [leaderForm, setLeaderForm] = useState({
    section: 'Branch' as HruaituSection,
    groupName: 'Petera Group' as string,
    name: '',
    role: '',
    subCommitteeRole: '',
    phone: '',
    photoUrl: '',
    sortOrder: 1,
  });
  const [showLeaderForm, setShowLeaderForm] = useState(false);

  // Nun tuihalte tan Form State
  const [editingCareId, setEditingCareId] = useState<string | null>(null);
  const [careForm, setCareForm] = useState({
    name: '',
    role: '',
    phone: '',
    note: '',
    photoUrl: '',
    sortOrder: 1,
  });
  const [showCareForm, setShowCareForm] = useState(false);

  // Authorized Admin Form State
  const [adminEmail, setAdminEmail] = useState('');
  const [adminLabel, setAdminLabel] = useState('');

  const flashStatus = (type: 'ok' | 'err', text: string) => {
    setStatusMessage({ type, text });
    if (type === 'ok') {
      setTimeout(() => {
        setStatusMessage((curr) => (curr?.text === text ? null : curr));
      }, 3500);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthLoading(true);
    setStatusMessage(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      flashStatus(
        'err',
        err instanceof Error ? err.message : 'Google Sign-In failed. Please try again.'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setStatusMessage(null);
  };

  const reportWriteError = (err: unknown, op: OperationType, path: string) => {
    const info = buildFirestoreErrorInfo(err, op, path);
    console.error('Firestore Write Error:', JSON.stringify(info));
    flashStatus('err', `Permission or save error on ${path}: ${info.error}`);
  };

  const handleDeleteDocument = async (colName: string, docId: string) => {
    setSaving(true);
    try {
      await deleteDoc(doc(db, colName, docId));
      setConfirmDeleteId(null);
      flashStatus('ok', 'Item deleted successfully.');
    } catch (err) {
      reportWriteError(err, OperationType.DELETE, `${colName}/${docId}`);
    } finally {
      setSaving(false);
    }
  };

  // --- NOTICE HANDLERS ---
  const openNewNotice = () => {
    setEditingNoticeId(null);
    setNoticeForm({ title: '', date: '', description: '', photoUrl: '' });
    setShowNoticeForm(true);
  };

  const openEditNotice = (n: NoticeDoc) => {
    setEditingNoticeId(n.id);
    setNoticeForm({
      title: n.title,
      date: n.date,
      description: n.description,
      photoUrl: n.photoUrl || '',
    });
    setShowNoticeForm(true);
  };

  const saveNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticeForm.title.trim() || !noticeForm.description.trim()) {
      flashStatus('err', 'Title and description are required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: noticeForm.title.trim(),
        date: noticeForm.date.trim() || new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
        description: noticeForm.description.trim(),
        photoUrl: noticeForm.photoUrl.trim(),
        updatedAt: serverTimestamp(),
      };
      if (editingNoticeId) {
        await updateDoc(doc(db, 'notices', editingNoticeId), payload);
        flashStatus('ok', 'Branch notice updated.');
      } else {
        await addDoc(collection(db, 'notices'), {
          ...payload,
          createdAt: serverTimestamp(),
        });
        flashStatus('ok', 'Branch notice published.');
      }
      setShowNoticeForm(false);
    } catch (err) {
      reportWriteError(
        err,
        editingNoticeId ? OperationType.UPDATE : OperationType.CREATE,
        editingNoticeId ? `notices/${editingNoticeId}` : 'notices'
      );
    } finally {
      setSaving(false);
    }
  };

  // --- GROUP NEWS HANDLERS ---
  const openNewGroupNews = () => {
    setEditingGroupNewsId(null);
    setGroupNewsForm({
      groupName: 'Petera Group',
      title: '',
      date: '',
      description: '',
      photoUrl: '',
    });
    setShowGroupNewsForm(true);
  };

  const openEditGroupNews = (g: GroupNewsDoc) => {
    setEditingGroupNewsId(g.id);
    setGroupNewsForm({
      groupName: normalizeGroupName(g.groupName) || 'Petera Group',
      title: g.title,
      date: g.date,
      description: g.description,
      photoUrl: g.photoUrl || '',
    });
    setShowGroupNewsForm(true);
  };

  const saveGroupNews = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupNewsForm.title.trim() || !groupNewsForm.description.trim()) {
      flashStatus('err', 'Title and description are required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        groupName: groupNewsForm.groupName,
        title: groupNewsForm.title.trim(),
        date: groupNewsForm.date.trim() || new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
        description: groupNewsForm.description.trim(),
        photoUrl: groupNewsForm.photoUrl.trim(),
        updatedAt: serverTimestamp(),
      };
      if (editingGroupNewsId) {
        await updateDoc(doc(db, 'group_news', editingGroupNewsId), payload);
        flashStatus('ok', 'Group news updated.');
      } else {
        await addDoc(collection(db, 'group_news'), {
          ...payload,
          createdAt: serverTimestamp(),
        });
        flashStatus('ok', 'Group news published.');
      }
      setShowGroupNewsForm(false);
    } catch (err) {
      reportWriteError(
        err,
        editingGroupNewsId ? OperationType.UPDATE : OperationType.CREATE,
        editingGroupNewsId ? `group_news/${editingGroupNewsId}` : 'group_news'
      );
    } finally {
      setSaving(false);
    }
  };

  // --- PROGRAM HANDLERS ---
  const openNewProgram = () => {
    setEditingProgramId(null);
    setProgramForm({
      title: '',
      category: 'Inkhawm',
      date: '',
      time: '',
      venue: '',
      hruaitu: '',
      tantu: '',
      speakerRole: 'Thusawitu',
      thusawitu: '',
      thupui: '',
      miHlatePualaTawngtai: '',
      bibleChhiarRualHruaitu: '',
      specialItem: '',
      extraChanvos: [],
      notePawimawh: '',
      featured: false,
      sortOrder: programs.length + 1,
    });
    setShowProgramForm(true);
  };

  const openEditProgram = (p: ProgramDoc) => {
    setEditingProgramId(p.id);
    setProgramForm({
      title: p.title,
      category: p.category.toLowerCase().includes('fellowship') ? 'Fellowship' : 'Inkhawm',
      date: p.date,
      time: p.time || '',
      venue: p.venue || '',
      hruaitu: p.hruaitu || '',
      tantu: p.tantu || '',
      speakerRole: p.speakerRole || 'Thusawitu',
      thusawitu: p.thusawitu || '',
      thupui: p.thupui || '',
      miHlatePualaTawngtai: p.miHlatePualaTawngtai || '',
      bibleChhiarRualHruaitu: p.bibleChhiarRualHruaitu || '',
      specialItem: p.specialItem || '',
      extraChanvos: normalizeExtraChanvos(p.extraChanvos),
      notePawimawh: p.notePawimawh || '',
      featured: Boolean(p.featured),
      sortOrder: p.sortOrder ?? 1,
    });
    setShowProgramForm(true);
  };

  const saveProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!programForm.title.trim() || !programForm.date.trim()) {
      flashStatus('err', 'Program title and date are required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: programForm.title.trim(),
        category: programForm.category,
        date: programForm.date.trim(),
        time: programForm.time.trim(),
        venue: programForm.venue.trim(),
        hruaitu: programForm.hruaitu.trim(),
        tantu: programForm.tantu.trim(),
        speakerRole: programForm.speakerRole.trim(),
        thusawitu: programForm.thusawitu.trim(),
        thupui: programForm.thupui.trim(),
        miHlatePualaTawngtai: programForm.miHlatePualaTawngtai.trim(),
        bibleChhiarRualHruaitu: programForm.bibleChhiarRualHruaitu.trim(),
        specialItem: programForm.specialItem.trim(),
        extraChanvos: programForm.extraChanvos.filter(
          (item) => item.role.trim() || item.name.trim()
        ),
        notePawimawh: programForm.notePawimawh.trim(),
        featured: programForm.featured,
        sortOrder: Number(programForm.sortOrder) || 0,
      };
      if (editingProgramId) {
        await updateDoc(doc(db, 'programs', editingProgramId), payload);
        flashStatus('ok', 'Program updated.');
      } else {
        await addDoc(collection(db, 'programs'), payload);
        flashStatus('ok', 'Program added.');
      }
      setShowProgramForm(false);
    } catch (err) {
      reportWriteError(
        err,
        editingProgramId ? OperationType.UPDATE : OperationType.CREATE,
        editingProgramId ? `programs/${editingProgramId}` : 'programs'
      );
    } finally {
      setSaving(false);
    }
  };

  // --- HRUAITUTE HANDLERS ---
  const openNewLeader = () => {
    setEditingLeaderId(null);
    setLeaderForm({
      section: 'Branch',
      groupName: 'Petera Group',
      name: '',
      role: '',
      subCommitteeRole: '',
      phone: '',
      photoUrl: '',
      sortOrder: hruaitute.length + 1,
    });
    setShowLeaderForm(true);
  };

  const openEditLeader = (l: HruaituDoc) => {
    setEditingLeaderId(l.id);
    setLeaderForm({
      section: normalizeHruaituSection(l.section),
      groupName: normalizeGroupName(l.groupName) || 'Petera Group',
      name: l.name,
      role: l.role,
      subCommitteeRole: l.subCommitteeRole || '',
      phone: l.phone || '',
      photoUrl: l.photoUrl || '',
      sortOrder: l.sortOrder ?? 1,
    });
    setShowLeaderForm(true);
  };

  const saveLeader = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaderForm.name.trim() || !leaderForm.role.trim()) {
      flashStatus('err', 'Leader name and role are required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        section: leaderForm.section,
        groupName: leaderForm.section === 'Group' ? leaderForm.groupName : '',
        name: leaderForm.name.trim(),
        role: leaderForm.role.trim(),
        subCommitteeRole: leaderForm.subCommitteeRole.trim(),
        phone: leaderForm.phone.trim(),
        photoUrl: leaderForm.photoUrl.trim(),
        sortOrder: Number(leaderForm.sortOrder) || 0,
      };
      if (editingLeaderId) {
        await updateDoc(doc(db, 'hruaitute', editingLeaderId), payload);
        flashStatus('ok', 'Leader updated.');
      } else {
        await addDoc(collection(db, 'hruaitute'), payload);
        flashStatus('ok', 'Leader added.');
      }
      setShowLeaderForm(false);
    } catch (err) {
      reportWriteError(
        err,
        editingLeaderId ? OperationType.UPDATE : OperationType.CREATE,
        editingLeaderId ? `hruaitute/${editingLeaderId}` : 'hruaitute'
      );
    } finally {
      setSaving(false);
    }
  };

  // --- NUN TUIHALTE TAN HANDLERS ---
  const openNewCare = () => {
    setEditingCareId(null);
    setCareForm({
      name: '',
      role: '',
      phone: '',
      note: '',
      photoUrl: '',
      sortOrder: nunTuihalteTan.length + 1,
    });
    setShowCareForm(true);
  };

  const openEditCare = (c: NunTuihalteTanDoc) => {
    setEditingCareId(c.id);
    setCareForm({
      name: c.name,
      role: c.role,
      phone: c.phone || '',
      note: c.note || '',
      photoUrl: c.photoUrl || '',
      sortOrder: c.sortOrder ?? 1,
    });
    setShowCareForm(true);
  };

  const saveCare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!careForm.name.trim() || !careForm.role.trim()) {
      flashStatus('err', 'Name and role are required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: careForm.name.trim(),
        role: careForm.role.trim(),
        phone: careForm.phone.trim(),
        note: careForm.note.trim(),
        photoUrl: careForm.photoUrl.trim(),
        sortOrder: Number(careForm.sortOrder) || 0,
      };
      if (editingCareId) {
        await updateDoc(doc(db, 'nun_tuihalte_tan', editingCareId), payload);
        flashStatus('ok', 'Contact updated.');
      } else {
        await addDoc(collection(db, 'nun_tuihalte_tan'), payload);
        flashStatus('ok', 'Contact added.');
      }
      setShowCareForm(false);
    } catch (err) {
      reportWriteError(
        err,
        editingCareId ? OperationType.UPDATE : OperationType.CREATE,
        editingCareId ? `nun_tuihalte_tan/${editingCareId}` : 'nun_tuihalte_tan'
      );
    } finally {
      setSaving(false);
    }
  };

  // --- AUTHORIZED ADMINS HANDLERS ---
  const addAuthorizedAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedEmail = adminEmail.trim().toLowerCase();
    if (!cleanedEmail || !cleanedEmail.includes('@')) {
      flashStatus('err', 'Enter a valid Google email address.');
      return;
    }
    setSaving(true);
    try {
      await addDoc(collection(db, 'authorized_admins'), {
        email: cleanedEmail,
        label: adminLabel.trim() || 'Branch Admin',
      });
      setAdminEmail('');
      setAdminLabel('');
      flashStatus('ok', `Added ${cleanedEmail} to authorized admins.`);
    } catch (err) {
      reportWriteError(err, OperationType.CREATE, 'authorized_admins');
    } finally {
      setSaving(false);
    }
  };

  if (!authReady) {
    return (
      <div className="bg-white border border-[#E6DDD3] rounded-2xl p-8 text-center">
        <Loader2 className="w-6 h-6 animate-spin text-[#4A2C1D] mx-auto" />
        <p className="mt-2 text-sm text-[#6E584B]">Checking authentication...</p>
      </div>
    );
  }

  // Not signed in -> Google Sign-In Gate
  if (!user) {
    return (
      <div className="max-w-lg mx-auto bg-white border border-[#E6DDD3] rounded-2xl p-6 md:p-8 shadow-[0_1px_3px_rgba(74,44,29,0.04)]">
        <div className="w-12 h-12 rounded-2xl bg-[#F3EDE6] text-[#4A2C1D] flex items-center justify-center">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <h1 className="mt-4 text-2xl font-bold text-[#24140D]">Admin Panel</h1>
        <p className="mt-2 text-sm text-[#6E584B] leading-relaxed">
          Sign in with an authorized Google account to manage Branch Thu Thar, Group News, Inkhawm Hun Ruat, Hruaitute, Nun tuihalte tan, and Admin access.
        </p>

        {statusMessage && statusMessage.type === 'err' && (
          <div className="mt-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-[#8B2E2E]">
            {statusMessage.text}
          </div>
        )}

        <button
          type="button"
          onClick={() => void handleGoogleSignIn()}
          disabled={authLoading}
          className="mt-6 w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-[#4A2C1D] text-white text-sm font-semibold hover:bg-[#3B2216] transition-colors min-h-[48px] disabled:opacity-60"
        >
          {authLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <LogIn className="w-4 h-4" />
          )}
          <span>Sign in with Google</span>
        </button>
      </div>
    );
  }

  // Signed in, but not authorized
  if (!isAuthorizedAdmin) {
    return (
      <div className="max-w-lg mx-auto bg-white border border-[#E6DDD3] rounded-2xl p-6 md:p-8 shadow-[0_1px_3px_rgba(74,44,29,0.04)]">
        <h1 className="text-2xl font-bold text-[#24140D]">Access Restricted</h1>
        <p className="mt-2 text-sm text-[#6E584B] leading-relaxed">
          Signed in as <strong className="text-[#24140D]">{user.email}</strong>. This Google account is not listed in <code className="text-xs bg-[#F3EDE6] px-1.5 py-0.5 rounded">authorized_admins</code>.
        </p>
        <p className="mt-2 text-xs text-[#6E584B]">
          Ask the Super Admin to add your email, or sign in with an authorized branch account.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#4A2C1D] text-white text-sm font-semibold hover:bg-[#3B2216] min-h-[44px]"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    );
  }

  const renderDeleteButton = (col: string, id: string) => {
    const key = `${col}:${id}`;
    if (confirmDeleteId === key) {
      return (
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleDeleteDocument(col, id)}
            className="px-3 py-1.5 rounded-lg bg-[#8B2E2E] text-white text-xs font-semibold hover:bg-[#702222] min-h-[36px]"
          >
            Confirm
          </button>
          <button
            type="button"
            onClick={() => setConfirmDeleteId(null)}
            className="px-2.5 py-1.5 rounded-lg border border-[#E6DDD3] bg-white text-xs font-medium text-[#6E584B] min-h-[36px]"
          >
            Cancel
          </button>
        </div>
      );
    }
    return (
      <button
        type="button"
        onClick={() => setConfirmDeleteId(key)}
        className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-[#E6DDD3] text-[#8B2E2E] hover:bg-red-50 transition-colors"
        aria-label="Delete item"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="bg-white border border-[#E6DDD3] rounded-2xl p-5 md:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#7A4E33]">
            {isSuperAdmin ? 'Super Admin' : 'Authorized Admin'} · {user.email}
          </p>
          <h1 className="mt-0.5 text-2xl font-bold text-[#24140D]">
            Branch Admin Console
          </h1>
        </div>

        <button
          type="button"
          onClick={() => void handleSignOut()}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] text-[#4A2C1D] text-sm font-semibold hover:bg-[#F3EDE6] transition-colors min-h-[44px] self-start sm:self-auto"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>

      {statusMessage && (
        <div
          className={`rounded-xl px-4 py-3 text-sm font-medium flex items-center justify-between gap-3 border ${
            statusMessage.type === 'ok'
              ? 'bg-[#F3EDE6] border-[#D6C8BA] text-[#24140D]'
              : 'bg-red-50 border-red-200 text-[#8B2E2E]'
          }`}
        >
          <span className="flex items-center gap-2">
            {statusMessage.type === 'ok' && <Check className="w-4 h-4 text-[#4A2C1D]" />}
            {statusMessage.text}
          </span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="p-1 text-current opacity-70 hover:opacity-100"
            aria-label="Dismiss message"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Admin Collection Tabs */}
      <div className="flex items-center gap-1.5 p-1.5 bg-[#F3EDE6] border border-[#E6DDD3] rounded-xl overflow-x-auto no-scrollbar">
        {ADMIN_TABS.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setActiveTab(tab.key);
                setConfirmDeleteId(null);
              }}
              className={`px-4 py-2 rounded-lg text-xs md:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors min-h-[40px] ${
                active
                  ? 'bg-[#4A2C1D] text-white shadow-sm'
                  : 'text-[#6E584B] hover:text-[#24140D] hover:bg-white/60'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 1. BRANCH THU THAR */}
      {activeTab === 'notices' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-[#24140D]">
              Notices ({notices.length})
            </h2>
            <button
              type="button"
              onClick={openNewNotice}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#4A2C1D] text-white text-sm font-semibold hover:bg-[#3B2216] min-h-[44px]"
            >
              <Plus className="w-4 h-4" />
              <span>Add Notice</span>
            </button>
          </div>

          {showNoticeForm && (
            <form
              onSubmit={(e) => void saveNotice(e)}
              className="bg-white border border-[#E6DDD3] rounded-2xl p-5 md:p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[#24140D]">
                  {editingNoticeId ? 'Edit Notice' : 'New Branch Thu Thar'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowNoticeForm(false)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#6E584B] hover:bg-[#F3EDE6]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-[#24140D] mb-1.5">
                    Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={noticeForm.title}
                    onChange={(e) => setNoticeForm({ ...noticeForm, title: e.target.value })}
                    className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D] min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#24140D] mb-1.5">
                    Date
                  </label>
                  <input
                    type="text"
                    value={noticeForm.date}
                    onChange={(e) => setNoticeForm({ ...noticeForm, date: e.target.value })}
                    placeholder="e.g. 1 Dec 2026"
                    className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D] min-h-[44px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#24140D] mb-1.5">
                  Description *
                </label>
                <textarea
                  required
                  rows={4}
                  value={noticeForm.description}
                  onChange={(e) => setNoticeForm({ ...noticeForm, description: e.target.value })}
                  className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D]"
                />
              </div>

              <PhotoAttachmentField
                value={noticeForm.photoUrl}
                onChange={(url) => setNoticeForm({ ...noticeForm, photoUrl: url })}
                folder="notices"
              />

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNoticeForm(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#E6DDD3] text-sm font-semibold text-[#6E584B] min-h-[44px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-[#4A2C1D] text-white text-sm font-semibold hover:bg-[#3B2216] min-h-[44px] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingNoticeId ? 'Update Notice' : 'Publish Notice'}
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {notices.map((n) => (
              <div
                key={n.id}
                className="bg-white border border-[#E6DDD3] rounded-2xl p-4 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  {n.photoUrl && (
                    <img
                      src={n.photoUrl}
                      alt={n.title}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-xl object-cover border border-[#E6DDD3] shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs text-[#6E584B] tabular-nums">
                      {n.date || formatDisplayDate(n.createdAt)}
                    </p>
                    <h3 className="text-sm md:text-base font-bold text-[#24140D] truncate">
                      {n.title}
                    </h3>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditNotice(n)}
                    className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-[#E6DDD3] text-[#4A2C1D] hover:bg-[#F3EDE6]"
                    aria-label={`Edit ${n.title}`}
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  {renderDeleteButton('notices', n.id)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. GROUP NEWS */}
      {activeTab === 'group_news' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-[#24140D]">
              Group News ({groupNews.length})
            </h2>
            <button
              type="button"
              onClick={openNewGroupNews}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#4A2C1D] text-white text-sm font-semibold hover:bg-[#3B2216] min-h-[44px]"
            >
              <Plus className="w-4 h-4" />
              <span>Add Group News</span>
            </button>
          </div>

          {showGroupNewsForm && (
            <form
              onSubmit={(e) => void saveGroupNews(e)}
              className="bg-white border border-[#E6DDD3] rounded-2xl p-5 md:p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[#24140D]">
                  {editingGroupNewsId ? 'Edit Group News' : 'New Group News'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowGroupNewsForm(false)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#6E584B] hover:bg-[#F3EDE6]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-[#24140D] mb-1.5">
                    Group *
                  </label>
                  <select
                    value={groupNewsForm.groupName}
                    onChange={(e) =>
                      setGroupNewsForm({ ...groupNewsForm, groupName: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D] min-h-[44px]"
                  >
                    {KTP_GROUPS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#24140D] mb-1.5">
                    Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={groupNewsForm.title}
                    onChange={(e) => setGroupNewsForm({ ...groupNewsForm, title: e.target.value })}
                    className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D] min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#24140D] mb-1.5">
                    Date
                  </label>
                  <input
                    type="text"
                    value={groupNewsForm.date}
                    onChange={(e) => setGroupNewsForm({ ...groupNewsForm, date: e.target.value })}
                    placeholder="e.g. 1 Dec 2026"
                    className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D] min-h-[44px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#24140D] mb-1.5">
                  Description *
                </label>
                <textarea
                  required
                  rows={4}
                  value={groupNewsForm.description}
                  onChange={(e) =>
                    setGroupNewsForm({ ...groupNewsForm, description: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D]"
                />
              </div>

              <PhotoAttachmentField
                value={groupNewsForm.photoUrl}
                onChange={(url) => setGroupNewsForm({ ...groupNewsForm, photoUrl: url })}
                folder="group_news"
              />

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowGroupNewsForm(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#E6DDD3] text-sm font-semibold text-[#6E584B] min-h-[44px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-[#4A2C1D] text-white text-sm font-semibold hover:bg-[#3B2216] min-h-[44px] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingGroupNewsId ? 'Update News' : 'Publish News'}
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {groupNews.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-[#E6DDD3] rounded-2xl p-4 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  {item.photoUrl && (
                    <img
                      src={item.photoUrl}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-xl object-cover border border-[#E6DDD3] shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs text-[#6E584B] tabular-nums">
                      {normalizeGroupName(item.groupName)} ·{' '}
                      {item.date || formatDisplayDate(item.createdAt)}
                    </p>
                    <h3 className="text-sm md:text-base font-bold text-[#24140D] truncate">
                      {item.title}
                    </h3>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditGroupNews(item)}
                    className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-[#E6DDD3] text-[#4A2C1D] hover:bg-[#F3EDE6]"
                    aria-label={`Edit ${item.title}`}
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  {renderDeleteButton('group_news', item.id)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. INKHAWM HUN RUAT */}
      {activeTab === 'programs' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-[#24140D]">
              Programs ({programs.length})
            </h2>
            <button
              type="button"
              onClick={openNewProgram}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#4A2C1D] text-white text-sm font-semibold hover:bg-[#3B2216] min-h-[44px]"
            >
              <Plus className="w-4 h-4" />
              <span>Add Program</span>
            </button>
          </div>

          {showProgramForm && (
            <form
              onSubmit={(e) => void saveProgram(e)}
              className="bg-white border border-[#E6DDD3] rounded-2xl p-5 md:p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[#24140D]">
                  {editingProgramId ? 'Edit Program' : 'New Program Schedule'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowProgramForm(false)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#6E584B] hover:bg-[#F3EDE6]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-[#24140D] mb-1.5">
                    Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={programForm.title}
                    onChange={(e) => setProgramForm({ ...programForm, title: e.target.value })}
                    className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D] min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#24140D] mb-1.5">
                    Category *
                  </label>
                  <select
                    value={programForm.category}
                    onChange={(e) =>
                      setProgramForm({
                        ...programForm,
                        category: e.target.value as ProgramCategory,
                      })
                    }
                    className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D] min-h-[44px]"
                  >
                    <option value="Inkhawm">Inkhawm</option>
                    <option value="Fellowship">Fellowship</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#24140D] mb-1.5">
                    Sort Order
                  </label>
                  <input
                    type="number"
                    value={programForm.sortOrder}
                    onChange={(e) =>
                      setProgramForm({
                        ...programForm,
                        sortOrder: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D] min-h-[44px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-[#24140D] mb-1.5">
                    Date *
                  </label>
                  <input
                    type="text"
                    required
                    value={programForm.date}
                    onChange={(e) => setProgramForm({ ...programForm, date: e.target.value })}
                    placeholder="e.g. Pathianni, 7 Dec 2026"
                    className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D] min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#24140D] mb-1.5">
                    Time
                  </label>
                  <input
                    type="text"
                    value={programForm.time}
                    onChange={(e) => setProgramForm({ ...programForm, time: e.target.value })}
                    placeholder="e.g. 7:00 PM"
                    className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D] min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#24140D] mb-1.5">
                    Venue
                  </label>
                  <input
                    type="text"
                    value={programForm.venue}
                    onChange={(e) => setProgramForm({ ...programForm, venue: e.target.value })}
                    placeholder="e.g. Biak In / Hall"
                    className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D] min-h-[44px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-[#24140D] mb-1.5">
                    Hruaitu
                  </label>
                  <input
                    type="text"
                    value={programForm.hruaitu}
                    onChange={(e) => setProgramForm({ ...programForm, hruaitu: e.target.value })}
                    className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D] min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#24140D] mb-1.5">
                    Tantu
                  </label>
                  <input
                    type="text"
                    value={programForm.tantu}
                    onChange={(e) => setProgramForm({ ...programForm, tantu: e.target.value })}
                    className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D] min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#24140D] mb-1.5">
                    Speaker Role Label
                  </label>
                  <input
                    type="text"
                    value={programForm.speakerRole}
                    onChange={(e) =>
                      setProgramForm({ ...programForm, speakerRole: e.target.value })
                    }
                    placeholder="e.g. Thusawitu / Sharing"
                    className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D] min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#24140D] mb-1.5">
                    Thusawitu
                  </label>
                  <input
                    type="text"
                    value={programForm.thusawitu}
                    onChange={(e) => setProgramForm({ ...programForm, thusawitu: e.target.value })}
                    className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D] min-h-[44px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-[#24140D] mb-1.5">
                    Thupui
                  </label>
                  <input
                    type="text"
                    value={programForm.thupui}
                    onChange={(e) => setProgramForm({ ...programForm, thupui: e.target.value })}
                    className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D] min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#24140D] mb-1.5">
                    Special Item
                  </label>
                  <input
                    type="text"
                    value={programForm.specialItem}
                    onChange={(e) =>
                      setProgramForm({ ...programForm, specialItem: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D] min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#24140D] mb-1.5">
                    Mi Hlate Puala Tawngtai
                  </label>
                  <input
                    type="text"
                    value={programForm.miHlatePualaTawngtai}
                    onChange={(e) =>
                      setProgramForm({
                        ...programForm,
                        miHlatePualaTawngtai: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D] min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#24140D] mb-1.5">
                    Bible Chhiar Rual Hruaitu
                  </label>
                  <input
                    type="text"
                    value={programForm.bibleChhiarRualHruaitu}
                    onChange={(e) =>
                      setProgramForm({
                        ...programForm,
                        bibleChhiarRualHruaitu: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D] min-h-[44px]"
                  />
                </div>
              </div>

              {/* Extra Chanvos Builder */}
              <div className="space-y-2.5 pt-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-semibold text-[#24140D]">
                    Extra Chanvos
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setProgramForm({
                        ...programForm,
                        extraChanvos: [...programForm.extraChanvos, { role: '', name: '' }],
                      })
                    }
                    className="text-xs font-semibold text-[#4A2C1D] hover:text-[#7A4E33] inline-flex items-center gap-1 min-h-[36px]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Chanvo</span>
                  </button>
                </div>

                {programForm.extraChanvos.map((ec, idx) => (
                  <div key={idx} className="flex gap-2 items-center">
                    <input
                      type="text"
                      placeholder="Role (e.g. Thawhlawm Khawntu)"
                      value={ec.role}
                      onChange={(e) => {
                        const updated = [...programForm.extraChanvos];
                        updated[idx] = { ...updated[idx], role: e.target.value };
                        setProgramForm({ ...programForm, extraChanvos: updated });
                      }}
                      className="flex-1 rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3 py-2 text-sm text-[#24140D] min-h-[42px]"
                    />
                    <input
                      type="text"
                      placeholder="Name"
                      value={ec.name}
                      onChange={(e) => {
                        const updated = [...programForm.extraChanvos];
                        updated[idx] = { ...updated[idx], name: e.target.value };
                        setProgramForm({ ...programForm, extraChanvos: updated });
                      }}
                      className="flex-1 rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3 py-2 text-sm text-[#24140D] min-h-[42px]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const updated = programForm.extraChanvos.filter((_, i) => i !== idx);
                        setProgramForm({ ...programForm, extraChanvos: updated });
                      }}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#8B2E2E] hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#24140D] mb-1.5">
                  Note Pawimawh
                </label>
                <textarea
                  rows={2}
                  value={programForm.notePawimawh}
                  onChange={(e) =>
                    setProgramForm({ ...programForm, notePawimawh: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D]"
                />
              </div>

              <label className="inline-flex items-center gap-2.5 cursor-pointer select-none min-h-[40px]">
                <input
                  type="checkbox"
                  checked={programForm.featured}
                  onChange={(e) =>
                    setProgramForm({ ...programForm, featured: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#4A2C1D] rounded"
                />
                <span className="text-sm font-semibold text-[#24140D]">
                  Feature on Home Dashboard
                </span>
              </label>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowProgramForm(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#E6DDD3] text-sm font-semibold text-[#6E584B] min-h-[44px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-[#4A2C1D] text-white text-sm font-semibold hover:bg-[#3B2216] min-h-[44px] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingProgramId ? 'Update Program' : 'Save Program'}
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {programs.map((p) => (
              <div
                key={p.id}
                className="bg-white border border-[#E6DDD3] rounded-2xl p-4 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-xs text-[#6E584B] tabular-nums">
                    {p.category} · {p.date} {p.time ? `· ${p.time}` : ''}
                    {p.featured ? ' · Featured' : ''}
                  </p>
                  <h3 className="text-sm md:text-base font-bold text-[#24140D] truncate">
                    {p.title}
                  </h3>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditProgram(p)}
                    className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-[#E6DDD3] text-[#4A2C1D] hover:bg-[#F3EDE6]"
                    aria-label={`Edit ${p.title}`}
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  {renderDeleteButton('programs', p.id)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. HRUAITUTE */}
      {activeTab === 'hruaitute' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-[#24140D]">
              Hruaitute ({hruaitute.length})
            </h2>
            <button
              type="button"
              onClick={openNewLeader}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#4A2C1D] text-white text-sm font-semibold hover:bg-[#3B2216] min-h-[44px]"
            >
              <Plus className="w-4 h-4" />
              <span>Add Leader</span>
            </button>
          </div>

          {showLeaderForm && (
            <form
              onSubmit={(e) => void saveLeader(e)}
              className="bg-white border border-[#E6DDD3] rounded-2xl p-5 md:p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[#24140D]">
                  {editingLeaderId ? 'Edit Leader' : 'New Leader'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowLeaderForm(false)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#6E584B] hover:bg-[#F3EDE6]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-[#24140D] mb-1.5">
                    Section *
                  </label>
                  <select
                    value={leaderForm.section}
                    onChange={(e) =>
                      setLeaderForm({
                        ...leaderForm,
                        section: e.target.value as HruaituSection,
                      })
                    }
                    className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D] min-h-[44px]"
                  >
                    <option value="Branch">Branch (OB)</option>
                    <option value="Branch Committee">Branch Committee</option>
                    <option value="Group">Group</option>
                  </select>
                </div>

                {leaderForm.section === 'Group' && (
                  <div>
                    <label className="block text-sm font-semibold text-[#24140D] mb-1.5">
                      Group Name *
                    </label>
                    <select
                      value={leaderForm.groupName}
                      onChange={(e) =>
                        setLeaderForm({ ...leaderForm, groupName: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D] min-h-[44px]"
                    >
                      {KTP_GROUPS.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-semibold text-[#24140D] mb-1.5">
                    Sort Order
                  </label>
                  <input
                    type="number"
                    value={leaderForm.sortOrder}
                    onChange={(e) =>
                      setLeaderForm({ ...leaderForm, sortOrder: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D] min-h-[44px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-[#24140D] mb-1.5">
                    Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={leaderForm.name}
                    onChange={(e) => setLeaderForm({ ...leaderForm, name: e.target.value })}
                    className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D] min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#24140D] mb-1.5">
                    Role *
                  </label>
                  <input
                    type="text"
                    required
                    value={leaderForm.role}
                    onChange={(e) => setLeaderForm({ ...leaderForm, role: e.target.value })}
                    placeholder="e.g. Leader / Secretary"
                    className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D] min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#24140D] mb-1.5">
                    Sub-Committee Role (Optional)
                  </label>
                  <input
                    type="text"
                    value={leaderForm.subCommitteeRole}
                    onChange={(e) =>
                      setLeaderForm({ ...leaderForm, subCommitteeRole: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D] min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#24140D] mb-1.5">
                    Phone Number (Optional)
                  </label>
                  <input
                    type="tel"
                    value={leaderForm.phone}
                    onChange={(e) => setLeaderForm({ ...leaderForm, phone: e.target.value })}
                    placeholder="e.g. 9862000000"
                    className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D] min-h-[44px]"
                  />
                </div>
              </div>

              <PhotoAttachmentField
                value={leaderForm.photoUrl}
                onChange={(url) => setLeaderForm({ ...leaderForm, photoUrl: url })}
                folder="hruaitute"
                label="Leader Photo (Optional)"
              />

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowLeaderForm(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#E6DDD3] text-sm font-semibold text-[#6E584B] min-h-[44px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-[#4A2C1D] text-white text-sm font-semibold hover:bg-[#3B2216] min-h-[44px] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingLeaderId ? 'Update Leader' : 'Save Leader'}
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {hruaitute.map((l) => (
              <div
                key={l.id}
                className="bg-white border border-[#E6DDD3] rounded-2xl p-4 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-xs text-[#6E584B]">
                    {normalizeHruaituSection(l.section)}
                    {l.groupName ? ` · ${normalizeGroupName(l.groupName)}` : ''} · #{l.sortOrder ?? 0}
                  </p>
                  <h3 className="text-sm md:text-base font-bold text-[#24140D] truncate">
                    {l.name} — <span className="font-medium text-[#6E584B]">{l.role}</span>
                  </h3>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditLeader(l)}
                    className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-[#E6DDD3] text-[#4A2C1D] hover:bg-[#F3EDE6]"
                    aria-label={`Edit ${l.name}`}
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  {renderDeleteButton('hruaitute', l.id)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. NUN TUIHALTE TAN */}
      {activeTab === 'nun_tuihalte_tan' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-[#24140D]">
              Nun tuihalte tan ({nunTuihalteTan.length})
            </h2>
            <button
              type="button"
              onClick={openNewCare}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#4A2C1D] text-white text-sm font-semibold hover:bg-[#3B2216] min-h-[44px]"
            >
              <Plus className="w-4 h-4" />
              <span>Add Contact</span>
            </button>
          </div>

          {showCareForm && (
            <form
              onSubmit={(e) => void saveCare(e)}
              className="bg-white border border-[#E6DDD3] rounded-2xl p-5 md:p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[#24140D]">
                  {editingCareId ? 'Edit Contact' : 'New Nun tuihalte tan Contact'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowCareForm(false)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#6E584B] hover:bg-[#F3EDE6]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-[#24140D] mb-1.5">
                    Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={careForm.name}
                    onChange={(e) => setCareForm({ ...careForm, name: e.target.value })}
                    className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D] min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#24140D] mb-1.5">
                    Role *
                  </label>
                  <input
                    type="text"
                    required
                    value={careForm.role}
                    onChange={(e) => setCareForm({ ...careForm, role: e.target.value })}
                    className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D] min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#24140D] mb-1.5">
                    Phone Number (Optional)
                  </label>
                  <input
                    type="tel"
                    value={careForm.phone}
                    onChange={(e) => setCareForm({ ...careForm, phone: e.target.value })}
                    className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D] min-h-[44px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold text-[#24140D] mb-1.5">
                    Note (Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={careForm.note}
                    onChange={(e) => setCareForm({ ...careForm, note: e.target.value })}
                    className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#24140D] mb-1.5">
                    Sort Order
                  </label>
                  <input
                    type="number"
                    value={careForm.sortOrder}
                    onChange={(e) =>
                      setCareForm({ ...careForm, sortOrder: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D] min-h-[44px]"
                  />
                </div>
              </div>

              <PhotoAttachmentField
                value={careForm.photoUrl}
                onChange={(url) => setCareForm({ ...careForm, photoUrl: url })}
                folder="nun_tuihalte_tan"
                label="Photo (Optional)"
              />

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCareForm(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#E6DDD3] text-sm font-semibold text-[#6E584B] min-h-[44px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-[#4A2C1D] text-white text-sm font-semibold hover:bg-[#3B2216] min-h-[44px] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingCareId ? 'Update Contact' : 'Save Contact'}
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {nunTuihalteTan.map((c) => (
              <div
                key={c.id}
                className="bg-white border border-[#E6DDD3] rounded-2xl p-4 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-xs text-[#6E584B]">
                    {c.role} · #{c.sortOrder ?? 0}
                  </p>
                  <h3 className="text-sm md:text-base font-bold text-[#24140D] truncate">
                    {c.name}
                  </h3>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditCare(c)}
                    className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-[#E6DDD3] text-[#4A2C1D] hover:bg-[#F3EDE6]"
                    aria-label={`Edit ${c.name}`}
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  {renderDeleteButton('nun_tuihalte_tan', c.id)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. AUTHORIZED ADMINS */}
      {activeTab === 'authorized_admins' && (
        <div className="space-y-5">
          <div className="bg-white border border-[#E6DDD3] rounded-2xl p-5 md:p-6">
            <h2 className="text-lg font-bold text-[#24140D]">Add Authorized Admin</h2>
            <p className="mt-1 text-xs text-[#6E584B]">
              Super Admin: <strong className="text-[#24140D]">{SUPER_ADMIN_EMAIL}</strong>
            </p>

            <form
              onSubmit={(e) => void addAuthorizedAdmin(e)}
              className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3 items-end"
            >
              <div>
                <label className="block text-xs font-semibold text-[#24140D] mb-1">
                  Google Email *
                </label>
                <input
                  type="email"
                  required
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="name@gmail.com"
                  className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D] min-h-[44px]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#24140D] mb-1">
                  Label / Role
                </label>
                <input
                  type="text"
                  value={adminLabel}
                  onChange={(e) => setAdminLabel(e.target.value)}
                  placeholder="e.g. Branch Secretary"
                  className="w-full rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D] min-h-[44px]"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#4A2C1D] text-white text-sm font-semibold hover:bg-[#3B2216] min-h-[44px] disabled:opacity-60"
              >
                <Plus className="w-4 h-4" />
                <span>Authorize Email</span>
              </button>
            </form>
          </div>

          <div className="space-y-3">
            <div className="bg-[#F3EDE6] border border-[#E6DDD3] rounded-2xl p-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#7A4E33]">Super Admin</p>
                <p className="text-sm font-bold text-[#24140D]">{SUPER_ADMIN_EMAIL}</p>
              </div>
              <span className="text-xs font-medium text-[#6E584B]">Protected</span>
            </div>

            {authorizedAdmins.map((admin) => (
              <div
                key={admin.id}
                className="bg-white border border-[#E6DDD3] rounded-2xl p-4 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-xs text-[#6E584B]">{admin.label || 'Authorized Admin'}</p>
                  <p className="text-sm font-bold text-[#24140D] truncate">{admin.email}</p>
                </div>
                {admin.email.toLowerCase() !== SUPER_ADMIN_EMAIL.toLowerCase() &&
                  renderDeleteButton('authorized_admins', admin.id)}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
