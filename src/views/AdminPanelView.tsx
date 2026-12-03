import React, { useEffect, useState } from 'react';
import { signInWithPopup, signInWithRedirect, signOut } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  Check,
  Edit3,
  ExternalLink,
  Loader2,
  LogIn,
  LogOut,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  auth,
  buildFirestoreErrorInfo,
  db,
  firebaseProjectId,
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
  MissionaryDoc,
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

export type AdminSection =
  | 'notices'
  | 'group_news'
  | 'programs'
  | 'hruaitute'
  | 'nun_tuihalte_tan'
  | 'missionaries'
  | 'group_stats'
  | 'authorized_admins';

interface AdminPanelViewProps {
  initialTab?: AdminSection;
}

const ADMIN_TABS: { key: AdminSection; label: string }[] = [
  { key: 'notices', label: 'Branch News' },
  { key: 'group_news', label: 'Group News' },
  { key: 'programs', label: 'Inkhawm Hun Ruat' },
  { key: 'hruaitute', label: 'Hruaitute' },
  { key: 'nun_tuihalte_tan', label: 'Nun Tuihalte Tan' },
  { key: 'missionaries', label: 'Missionary' },
  { key: 'group_stats', label: 'Member Dinhmun' },
  { key: 'authorized_admins', label: 'Authorized Admins' },
];

const MIZO_WEEKDAYS = [
  'Pathianni',
  'Thawhtanni',
  'Thawhlehni',
  'Nilaini',
  'Ningani',
  'Zirtawpni',
  'Inrinni',
];

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function formatMizoDate(d: Date): string {
  const weekday = MIZO_WEEKDAYS[d.getDay()];
  const day = d.getDate();
  const month = MONTH_SHORT[d.getMonth()];
  const year = d.getFullYear();
  return `${weekday}, ${day} ${month} ${year}`;
}

function getUpcomingDateOptions(daysAhead = 60): string[] {
  const today = new Date();
  const list: string[] = [];
  for (let i = 0; i < daysAhead; i++) {
    const dt = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    list.push(formatMizoDate(dt));
  }
  return list;
}

const PROGRAM_TIME_OPTIONS = [
  '6:00 AM',
  '6:30 AM',
  '10:00 AM',
  '1:00 PM',
  '1:30 PM',
  '2:00 PM',
  '6:00 PM',
  '6:30 PM',
  '7:00 PM',
  '7:30 PM',
  '8:00 PM',
];

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({ initialTab }) => {
  const {
    user,
    authReady,
    authError,
    clearAuthError,
    isAuthorizedAdmin,
    isSuperAdmin,
    notices,
    groupNews,
    programs,
    hruaitute,
    nunTuihalteTan,
    missionaries,
    groupMemberDinhmun,
    authorizedAdmins,
  } = useKtpData();

  const [activeTab, setActiveTab] = useState<AdminSection>(initialTab || 'notices');

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);
  const [authLoading, setAuthLoading] = useState(false);
  const [showRedirectFallback, setShowRedirectFallback] = useState(false);
  const [authErrorMeta, setAuthErrorMeta] = useState<{
    code: string;
    message: string;
    consoleUrl?: string;
    consoleLabel?: string;
  } | null>(null);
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
    tawngtairual: '',
    speakerRole: 'Thuhriltu',
    thusawitu: '',
    thupui: '',
    miHlatePualaTawngtai: '',
    bibleChhiarRualHruaitu: '',
    extraChanvos: [] as ExtraChanvoItem[],
    notePawimawh: '',
    featured: false,
    sortOrder: 1,
  });
  const [showProgramForm, setShowProgramForm] = useState(false);
  const [customDateMode, setCustomDateMode] = useState(false);
  const [customTimeMode, setCustomTimeMode] = useState(false);
  const [programFormError, setProgramFormError] = useState<string | null>(null);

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

  // Missionary Form State
  const [editingMissionaryId, setEditingMissionaryId] = useState<string | null>(null);
  const [missionaryForm, setMissionaryForm] = useState({
    name: '',
    groupName: 'Petera Group' as string,
    chhuahKum: '',
    awmMeknaHmun: '',
    note: '',
    photoUrl: '',
    sortOrder: 1,
  });
  const [showMissionaryForm, setShowMissionaryForm] = useState(false);

  // Per-Group Member Dinhmun State
  type GroupDraftFields = {
    mipa: number;
    hmeichhia: number;
    boralMipa: number;
    boralHmeichhia: number;
    inneiMipa: number;
    inneiHmeichhia: number;
    inneiBiakInHawng: number;
    inneiHmunDang: number;
  };

  const [groupDinhmunDraft, setGroupDinhmunDraft] = useState<Record<string, GroupDraftFields>>(() => {
    const initial: Record<string, GroupDraftFields> = {};
    KTP_GROUPS.forEach((g) => {
      initial[g] = {
        mipa: 0,
        hmeichhia: 0,
        boralMipa: 0,
        boralHmeichhia: 0,
        inneiMipa: 0,
        inneiHmeichhia: 0,
        inneiBiakInHawng: 0,
        inneiHmunDang: 0,
      };
    });
    return initial;
  });

  useEffect(() => {
    const nextDraft: Record<string, GroupDraftFields> = {};
    KTP_GROUPS.forEach((groupName) => {
      const found = groupMemberDinhmun.find((g) => g.groupName === groupName);
      nextDraft[groupName] = {
        mipa: found?.mipa || 0,
        hmeichhia: found?.hmeichhia || 0,
        boralMipa: found?.boralMipa || 0,
        boralHmeichhia: found?.boralHmeichhia || 0,
        inneiMipa: found?.inneiMipa || 0,
        inneiHmeichhia: found?.inneiHmeichhia || 0,
        inneiBiakInHawng: found?.inneiBiakInHawng || 0,
        inneiHmunDang: found?.inneiHmunDang || 0,
      };
    });
    setGroupDinhmunDraft(nextDraft);
  }, [groupMemberDinhmun]);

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

  const formatAuthError = (err: unknown) => {
    const code = (err as { code?: string })?.code || '';
    const rawMsg = err instanceof Error ? err.message : String(err);
    const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';

    if (code === 'auth/unauthorized-domain') {
      setShowRedirectFallback(false);
      setAuthErrorMeta({
        code,
        message: `He domain (${currentHost}) hi Firebase Authentication Authorized Domains-ah add a la ngai. Firebase Console > Authentication > Settings > Authorized domains-ah "${currentHost}" dah lut rawh.`,
        consoleUrl: `https://console.firebase.google.com/project/${firebaseProjectId}/authentication/settings`,
        consoleLabel: 'Open Firebase Authorized Domains',
      });
      return;
    }

    if (code === 'auth/operation-not-allowed' || code === 'auth/configuration-not-found') {
      setShowRedirectFallback(false);
      setAuthErrorMeta({
        code,
        message: `Firebase Project (${firebaseProjectId}) Authentication-ah Google Sign-In provider enable a la ngai.`,
        consoleUrl: `https://console.firebase.google.com/project/${firebaseProjectId}/authentication/providers`,
        consoleLabel: 'Open Firebase Sign-in Providers',
      });
      return;
    }

    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request' ||
      code === 'auth/operation-not-supported-in-this-environment' ||
      code === 'auth/internal-error'
    ) {
      setShowRedirectFallback(true);
      setAuthErrorMeta({
        code: code || 'auth/popup-issue',
        message:
          code === 'auth/popup-closed-by-user'
            ? 'Google Sign-In popup kha khâr a ni. Sign in leh rawh emaw a hnuaia Redirect login hmang rawh.'
            : 'Browser/Mobile-in Sign-In popup a block emaw a hlawhtling lo. Popup phalsak la, emaw a hnuaia Redirect login button hmang rawh.',
      });
      return;
    }

    setAuthErrorMeta({
      code: code || 'auth/error',
      message: rawMsg || 'Google Sign-In failed. Please try again.',
    });
  };

  const handleGoogleSignIn = async () => {
    setAuthLoading(true);
    setStatusMessage(null);
    setAuthErrorMeta(null);
    clearAuthError();
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      formatAuthError(err);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleRedirectSignIn = async () => {
    setAuthLoading(true);
    setStatusMessage(null);
    setAuthErrorMeta(null);
    clearAuthError();
    try {
      await signInWithRedirect(auth, googleProvider);
    } catch (err) {
      formatAuthError(err);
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
        date:
          noticeForm.date.trim() ||
          new Date().toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          }),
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
        date:
          groupNewsForm.date.trim() ||
          new Date().toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          }),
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
  const dateDropdownOptions = getUpcomingDateOptions(60);

  const openNewProgram = () => {
    const defaultDate = dateDropdownOptions[0] || formatMizoDate(new Date());
    setEditingProgramId(null);
    setProgramFormError(null);
    setCustomDateMode(false);
    setCustomTimeMode(false);
    setProgramForm({
      title: '',
      category: 'Inkhawm',
      date: defaultDate,
      time: '7:00 PM',
      venue: '',
      hruaitu: '',
      tantu: '',
      tawngtairual: '',
      speakerRole: 'Thuhriltu',
      thusawitu: '',
      thupui: '',
      miHlatePualaTawngtai: '',
      bibleChhiarRualHruaitu: '',
      extraChanvos: [],
      notePawimawh: '',
      featured: false,
      sortOrder: programs.length + 1,
    });
    setShowProgramForm(true);
  };

  const openEditProgram = (p: ProgramDoc) => {
    const isFellowship = p.category.toLowerCase().includes('fellowship');
    const normalizedExtras = normalizeExtraChanvos(p.extraChanvos);
    const existingTawngtairual =
      p.tawngtairual?.trim() ||
      normalizedExtras.find((ec) => ec.role.trim().toLowerCase() === 'tawngtairual')?.name ||
      '';
    const filteredExtras = normalizedExtras.filter(
      (ec) => ec.role.trim().toLowerCase() !== 'tawngtairual'
    );
    const existingDate = p.date || '';
    const existingTime = p.time || '';
    const existingSpeakerRole =
      !p.speakerRole?.trim() || p.speakerRole.trim().toLowerCase() === 'thusawitu'
        ? 'Thuhriltu'
        : p.speakerRole.trim();

    setEditingProgramId(p.id);
    setProgramFormError(null);
    setCustomDateMode(Boolean(existingDate && !dateDropdownOptions.includes(existingDate)));
    setCustomTimeMode(Boolean(existingTime && !PROGRAM_TIME_OPTIONS.includes(existingTime)));
    setProgramForm({
      title: p.title || '',
      category: isFellowship ? 'Fellowship' : 'Inkhawm',
      date: existingDate || dateDropdownOptions[0] || '',
      time: existingTime,
      venue: p.venue || '',
      hruaitu: p.hruaitu || '',
      tantu: p.tantu || '',
      tawngtairual: existingTawngtairual,
      speakerRole: isFellowship ? 'Hun Hmangtu' : existingSpeakerRole,
      thusawitu: p.thusawitu || '',
      thupui: p.thupui || '',
      miHlatePualaTawngtai: p.miHlatePualaTawngtai || '',
      bibleChhiarRualHruaitu: p.bibleChhiarRualHruaitu || '',
      extraChanvos: filteredExtras,
      notePawimawh: p.notePawimawh || '',
      featured: Boolean(p.featured),
      sortOrder: p.sortOrder ?? 1,
    });
    setShowProgramForm(true);
  };

  const saveProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    setProgramFormError(null);
    const cleanedDate = programForm.date.trim();
    if (!cleanedDate) {
      const msg = 'Date thlan tur a ni (Date is required).';
      setProgramFormError(msg);
      flashStatus('err', msg);
      return;
    }

    const isFellowship = programForm.category === 'Fellowship';
    const cleanSortOrder = Number.isFinite(Number(programForm.sortOrder))
      ? Number(programForm.sortOrder)
      : 0;

    const cleanExtraChanvos = isFellowship
      ? []
      : programForm.extraChanvos
          .filter((item) => item.role.trim() || item.name.trim())
          .map((item) => ({
            role: item.role.trim(),
            name: item.name.trim(),
          }));

    const primaryPayload: Record<string, unknown> = isFellowship
      ? {
          title: '',
          category: 'Fellowship',
          date: cleanedDate,
          time: '',
          venue: programForm.venue.trim(),
          hruaitu: programForm.hruaitu.trim(),
          tantu: programForm.tantu.trim(),
          tawngtairual: programForm.tawngtairual.trim(),
          speakerRole: 'Hun Hmangtu',
          thusawitu: programForm.thusawitu.trim(),
          thupui: programForm.thupui.trim(),
          miHlatePualaTawngtai: '',
          bibleChhiarRualHruaitu: '',
          extraChanvos: [],
          notePawimawh: programForm.notePawimawh.trim(),
          featured: Boolean(programForm.featured),
          sortOrder: cleanSortOrder,
        }
      : {
          title: programForm.title.trim(),
          category: 'Inkhawm',
          date: cleanedDate,
          time: programForm.time.trim(),
          venue: programForm.venue.trim(),
          hruaitu: programForm.hruaitu.trim(),
          tantu: programForm.tantu.trim(),
          speakerRole: programForm.speakerRole.trim() || 'Thuhriltu',
          thusawitu: programForm.thusawitu.trim(),
          thupui: programForm.thupui.trim(),
          miHlatePualaTawngtai: programForm.miHlatePualaTawngtai.trim(),
          bibleChhiarRualHruaitu: programForm.bibleChhiarRualHruaitu.trim(),
          extraChanvos: cleanExtraChanvos,
          notePawimawh: programForm.notePawimawh.trim(),
          featured: Boolean(programForm.featured),
          sortOrder: cleanSortOrder,
        };

    const writeDocPayload = async (
      payloadToWrite: Record<string, unknown>,
      overwriteOnEdit = false
    ) => {
      if (editingProgramId) {
        if (overwriteOnEdit) {
          await setDoc(doc(db, 'programs', editingProgramId), {
            ...payloadToWrite,
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(doc(db, 'programs', editingProgramId), {
            ...payloadToWrite,
            updatedAt: serverTimestamp(),
          });
        }
      } else {
        await addDoc(collection(db, 'programs'), {
          ...payloadToWrite,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    };

    const targetPath = editingProgramId ? `programs/${editingProgramId}` : 'programs';
    setSaving(true);
    try {
      await writeDocPayload(primaryPayload, false);
      flashStatus('ok', editingProgramId ? 'Programme updated.' : 'Programme saved.');
      setShowProgramForm(false);
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      if (errMsg.toLowerCase().includes('permission')) {
        try {
          const fallbackPayload: Record<string, unknown> = {
            ...primaryPayload,
            title:
              (primaryPayload.title as string) ||
              (isFellowship ? 'Fellowship' : 'Inkhawm'),
          };
          if (isFellowship) {
            const tawngtairualText = programForm.tawngtairual.trim();
            delete fallbackPayload.tawngtairual;
            fallbackPayload.extraChanvos = tawngtairualText
              ? [{ role: 'Tawngtairual', name: tawngtairualText }]
              : [];
          }
          await writeDocPayload(fallbackPayload, Boolean(editingProgramId));
          flashStatus('ok', editingProgramId ? 'Programme updated.' : 'Programme saved.');
          setShowProgramForm(false);
          return;
        } catch (fallbackErr) {
          const info = buildFirestoreErrorInfo(
            fallbackErr,
            editingProgramId ? OperationType.UPDATE : OperationType.CREATE,
            targetPath
          );
          console.error('Firestore Write Error:', JSON.stringify(info));
          setProgramFormError(`Save failed: ${info.error}`);
          flashStatus('err', `Permission or save error on ${targetPath}: ${info.error}`);
          return;
        }
      }
      const info = buildFirestoreErrorInfo(
        err,
        editingProgramId ? OperationType.UPDATE : OperationType.CREATE,
        targetPath
      );
      console.error('Firestore Write Error:', JSON.stringify(info));
      setProgramFormError(`Save failed: ${info.error}`);
      flashStatus('err', `Save error on ${targetPath}: ${info.error}`);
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

  // --- MISSIONARY HANDLERS ---
  const openNewMissionary = () => {
    setEditingMissionaryId(null);
    setMissionaryForm({
      name: '',
      groupName: 'Petera Group',
      chhuahKum: '',
      awmMeknaHmun: '',
      note: '',
      photoUrl: '',
      sortOrder: missionaries.length + 1,
    });
    setShowMissionaryForm(true);
  };

  const openEditMissionary = (m: MissionaryDoc) => {
    setEditingMissionaryId(m.id);
    setMissionaryForm({
      name: m.name,
      groupName: normalizeGroupName(m.groupName),
      chhuahKum: m.chhuahKum || '',
      awmMeknaHmun: m.awmMeknaHmun || '',
      note: m.note || '',
      photoUrl: m.photoUrl || '',
      sortOrder: m.sortOrder ?? 1,
    });
    setShowMissionaryForm(true);
  };

  const saveMissionary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !missionaryForm.name.trim() ||
      !missionaryForm.chhuahKum.trim() ||
      !missionaryForm.awmMeknaHmun.trim()
    ) {
      flashStatus('err', 'Name, chhuah kum, leh awm mekna hmun dah khat rawh.');
      return;
    }
    setSaving(true);
    try {
      const basePayload = {
        name: missionaryForm.name.trim(),
        groupName: normalizeGroupName(missionaryForm.groupName),
        chhuahKum: missionaryForm.chhuahKum.trim(),
        awmMeknaHmun: missionaryForm.awmMeknaHmun.trim(),
        note: missionaryForm.note.trim(),
        photoUrl: missionaryForm.photoUrl.trim(),
        sortOrder: Number(missionaryForm.sortOrder) || 0,
        updatedAt: serverTimestamp(),
      };
      if (editingMissionaryId) {
        await updateDoc(doc(db, 'missionaries', editingMissionaryId), basePayload);
        flashStatus('ok', 'Missionary updated.');
      } else {
        await addDoc(collection(db, 'missionaries'), {
          ...basePayload,
          createdAt: serverTimestamp(),
        });
        flashStatus('ok', 'Missionary added.');
      }
      setShowMissionaryForm(false);
    } catch (err) {
      reportWriteError(
        err,
        editingMissionaryId ? OperationType.UPDATE : OperationType.CREATE,
        editingMissionaryId ? `missionaries/${editingMissionaryId}` : 'missionaries'
      );
    } finally {
      setSaving(false);
    }
  };

  // --- MEMBER DINHMUN (PER-GROUP) HANDLERS ---
  const saveMemberDinhmun = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await Promise.all(
        KTP_GROUPS.map((groupName, idx) => {
          const docId = groupName.toLowerCase().split(' ')[0];
          const g = groupDinhmunDraft[groupName] || {
            mipa: 0,
            hmeichhia: 0,
            boralMipa: 0,
            boralHmeichhia: 0,
            inneiMipa: 0,
            inneiHmeichhia: 0,
            inneiBiakInHawng: 0,
            inneiHmunDang: 0,
          };
          return setDoc(
            doc(db, 'group_stats', docId),
            {
              groupName,
              mipa: Math.max(0, Math.floor(Number(g.mipa) || 0)),
              hmeichhia: Math.max(0, Math.floor(Number(g.hmeichhia) || 0)),
              boralMipa: Math.max(0, Math.floor(Number(g.boralMipa) || 0)),
              boralHmeichhia: Math.max(0, Math.floor(Number(g.boralHmeichhia) || 0)),
              inneiMipa: Math.max(0, Math.floor(Number(g.inneiMipa) || 0)),
              inneiHmeichhia: Math.max(0, Math.floor(Number(g.inneiHmeichhia) || 0)),
              inneiBiakInHawng: Math.max(0, Math.floor(Number(g.inneiBiakInHawng) || 0)),
              inneiHmunDang: Math.max(0, Math.floor(Number(g.inneiHmunDang) || 0)),
              sortOrder: idx + 1,
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        })
      );
      flashStatus('ok', 'Member Dinhmun & Dashboard stats saved.');
    } catch (err) {
      reportWriteError(err, OperationType.WRITE, 'group_stats');
    } finally {
      setSaving(false);
    }
  };

  const updateGroupField = (
    groupName: string,
    field: keyof GroupDraftFields,
    value: string
  ) => {
    const clean = Math.max(0, Math.floor(Number(value) || 0));
    setGroupDinhmunDraft((prev) => ({
      ...prev,
      [groupName]: {
        ...(prev[groupName] || {
          mipa: 0,
          hmeichhia: 0,
          boralMipa: 0,
          boralHmeichhia: 0,
          inneiMipa: 0,
          inneiHmeichhia: 0,
          inneiBiakInHawng: 0,
          inneiHmunDang: 0,
        }),
        [field]: clean,
      },
    }));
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
      await setDoc(doc(db, 'authorized_admins', cleanedEmail), {
        email: cleanedEmail,
        label: adminLabel.trim() || 'Branch Admin',
      });
      setAdminEmail('');
      setAdminLabel('');
      flashStatus('ok', `Added ${cleanedEmail} to authorized admins.`);
    } catch (err) {
      reportWriteError(err, OperationType.WRITE, `authorized_admins/${cleanedEmail}`);
    } finally {
      setSaving(false);
    }
  };

  if (!authReady) {
    return (
      <div className="bg-surface border border-hairline rounded-2xl p-8 text-center">
        <Loader2 className="w-6 h-6 animate-spin text-accent mx-auto" />
        <p className="mt-2 text-sm text-ink-muted">Checking authentication...</p>
      </div>
    );
  }

  // Not signed in -> Google Sign-In Gate
  if (!user) {
    return (
      <div className="max-w-lg mx-auto bg-surface border border-hairline rounded-2xl p-6 md:p-8 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
        <div className="flex items-center gap-3">
          <img
            src="/assets/aistudio/KTP_LOGO_RGB_353e1be9.png"
            alt="Official KṬP Logo"
            referrerPolicy="no-referrer"
            className="w-12 h-12 object-contain shrink-0"
          />
          <div className="w-10 h-10 rounded-xl bg-subtle text-accent flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>
        <h1 className="mt-4 text-2xl font-bold text-ink">Admin Panel</h1>
        <p className="mt-2 text-sm text-ink-muted leading-relaxed">
          Sign in with an authorized Google account to manage Branch News, Group News, Inkhawm Hun Ruat, Hruaitute, Nun Tuihalte Tan, Branch Dinhmun, and Admin access.
        </p>

        {(authErrorMeta || authError || (statusMessage && statusMessage.type === 'err')) && (
          <div className="mt-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 px-4 py-3 text-xs text-red-700 dark:text-red-300 space-y-2">
            <p className="font-medium leading-relaxed">
              {authErrorMeta?.message || authError || statusMessage?.text}
            </p>
            {authErrorMeta?.code && (
              <p className="font-mono text-[11px] opacity-80">Code: {authErrorMeta.code}</p>
            )}
            {authErrorMeta?.consoleUrl && (
              <a
                href={authErrorMeta.consoleUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold underline hover:opacity-80"
              >
                <span>{authErrorMeta.consoleLabel}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={() => void handleGoogleSignIn()}
          disabled={authLoading}
          className="mt-6 w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-accent text-accent-fg text-sm font-semibold hover:bg-accent-hover transition-colors min-h-[48px] disabled:opacity-60"
        >
          {authLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <LogIn className="w-4 h-4" />
          )}
          <span>Sign in with Google</span>
        </button>

        {showRedirectFallback && (
          <button
            type="button"
            onClick={() => void handleGoogleRedirectSignIn()}
            disabled={authLoading}
            className="mt-3 w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-hairline bg-canvas text-ink text-xs font-semibold hover:bg-subtle transition-colors min-h-[44px] disabled:opacity-60"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign in via Redirect (Mobile / PWA)</span>
          </button>
        )}
      </div>
    );
  }

  // Signed in, but not authorized
  if (!isAuthorizedAdmin) {
    return (
      <div className="max-w-lg mx-auto bg-surface border border-hairline rounded-2xl p-6 md:p-8 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
        <h1 className="text-2xl font-bold text-ink">Access Restricted</h1>
        <p className="mt-2 text-sm text-ink-muted leading-relaxed">
          Signed in as <strong className="text-ink">{user.email}</strong>. This Google account is not listed in <code className="text-xs bg-subtle px-1.5 py-0.5 rounded">authorized_admins</code>.
        </p>
        <p className="mt-2 text-xs text-ink-muted">
          Ask the Super Admin to add your email, or sign in with an authorized branch account.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent text-accent-fg text-sm font-semibold hover:bg-accent-hover min-h-[44px]"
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
            className="px-2.5 py-1.5 rounded-lg border border-hairline bg-surface text-xs font-medium text-ink-muted min-h-[36px]"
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
        className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-hairline text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
        aria-label="Delete item"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="bg-surface border border-hairline rounded-2xl p-5 md:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-accent-soft">
            {isSuperAdmin ? 'Super Admin' : 'Authorized Admin'} · {user.email}
          </p>
          <h1 className="mt-0.5 text-2xl font-bold text-ink">
            Branch Admin Console
          </h1>
        </div>

        <button
          type="button"
          onClick={() => void handleSignOut()}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-hairline bg-canvas text-ink text-sm font-semibold hover:bg-subtle transition-colors min-h-[44px] self-start sm:self-auto"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>

      {statusMessage && (
        <div
          className={`rounded-xl px-4 py-3 text-sm font-medium flex items-center justify-between gap-3 border ${
            statusMessage.type === 'ok'
              ? 'bg-subtle border-hairline text-ink'
              : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
          }`}
        >
          <span className="flex items-center gap-2">
            {statusMessage.type === 'ok' && <Check className="w-4 h-4 text-accent" />}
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
      <div className="flex items-center gap-1.5 p-1.5 bg-subtle border border-hairline rounded-xl overflow-x-auto no-scrollbar">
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
                  ? 'bg-accent text-accent-fg shadow-sm'
                  : 'text-ink-muted hover:text-ink hover:bg-surface/60'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 1. BRANCH NEWS */}
      {activeTab === 'notices' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-ink">
              Notices ({notices.length})
            </h2>
            <button
              type="button"
              onClick={openNewNotice}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent text-accent-fg text-sm font-semibold hover:bg-accent-hover min-h-[44px]"
            >
              <Plus className="w-4 h-4" />
              <span>Add Notice</span>
            </button>
          </div>

          {showNoticeForm && (
            <form
              onSubmit={(e) => void saveNotice(e)}
              className="bg-surface border border-hairline rounded-2xl p-5 md:p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-ink">
                  {editingNoticeId ? 'Edit Notice' : 'New Branch News'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowNoticeForm(false)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-ink-muted hover:bg-subtle"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-ink mb-1.5">
                    Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={noticeForm.title}
                    onChange={(e) => setNoticeForm({ ...noticeForm, title: e.target.value })}
                    className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-ink mb-1.5">
                    Date
                  </label>
                  <input
                    type="text"
                    value={noticeForm.date}
                    onChange={(e) => setNoticeForm({ ...noticeForm, date: e.target.value })}
                    placeholder="e.g. 1 Dec 2026"
                    className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-ink mb-1.5">
                  Description *
                </label>
                <textarea
                  required
                  rows={4}
                  value={noticeForm.description}
                  onChange={(e) => setNoticeForm({ ...noticeForm, description: e.target.value })}
                  className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink"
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
                  className="px-4 py-2.5 rounded-xl border border-hairline text-sm font-semibold text-ink-muted min-h-[44px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-accent text-accent-fg text-sm font-semibold hover:bg-accent-hover min-h-[44px] disabled:opacity-60"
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
                className="bg-surface border border-hairline rounded-2xl p-4 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  {n.photoUrl && (
                    <img
                      src={n.photoUrl}
                      alt={n.title}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-xl object-cover border border-hairline shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs text-ink-muted tabular-nums">
                      {n.date || formatDisplayDate(n.createdAt)}
                    </p>
                    <h3 className="text-sm md:text-base font-bold text-ink truncate">
                      {n.title}
                    </h3>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditNotice(n)}
                    className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-hairline text-accent hover:bg-subtle"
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
            <h2 className="text-lg font-bold text-ink">
              Group News ({groupNews.length})
            </h2>
            <button
              type="button"
              onClick={openNewGroupNews}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent text-accent-fg text-sm font-semibold hover:bg-accent-hover min-h-[44px]"
            >
              <Plus className="w-4 h-4" />
              <span>Add Group News</span>
            </button>
          </div>

          {showGroupNewsForm && (
            <form
              onSubmit={(e) => void saveGroupNews(e)}
              className="bg-surface border border-hairline rounded-2xl p-5 md:p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-ink">
                  {editingGroupNewsId ? 'Edit Group News' : 'New Group News'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowGroupNewsForm(false)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-ink-muted hover:bg-subtle"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-ink mb-1.5">
                    Group *
                  </label>
                  <select
                    value={groupNewsForm.groupName}
                    onChange={(e) =>
                      setGroupNewsForm({ ...groupNewsForm, groupName: e.target.value })
                    }
                    className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                  >
                    {KTP_GROUPS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-ink mb-1.5">
                    Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={groupNewsForm.title}
                    onChange={(e) => setGroupNewsForm({ ...groupNewsForm, title: e.target.value })}
                    className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-ink mb-1.5">
                    Date
                  </label>
                  <input
                    type="text"
                    value={groupNewsForm.date}
                    onChange={(e) => setGroupNewsForm({ ...groupNewsForm, date: e.target.value })}
                    placeholder="e.g. 1 Dec 2026"
                    className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-ink mb-1.5">
                  Description *
                </label>
                <textarea
                  required
                  rows={4}
                  value={groupNewsForm.description}
                  onChange={(e) =>
                    setGroupNewsForm({ ...groupNewsForm, description: e.target.value })
                  }
                  className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink"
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
                  className="px-4 py-2.5 rounded-xl border border-hairline text-sm font-semibold text-ink-muted min-h-[44px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-accent text-accent-fg text-sm font-semibold hover:bg-accent-hover min-h-[44px] disabled:opacity-60"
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
                className="bg-surface border border-hairline rounded-2xl p-4 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  {item.photoUrl && (
                    <img
                      src={item.photoUrl}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-xl object-cover border border-hairline shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs text-ink-muted tabular-nums">
                      {normalizeGroupName(item.groupName)} ·{' '}
                      {item.date || formatDisplayDate(item.createdAt)}
                    </p>
                    <h3 className="text-sm md:text-base font-bold text-ink truncate">
                      {item.title}
                    </h3>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditGroupNews(item)}
                    className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-hairline text-accent hover:bg-subtle"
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
            <h2 className="text-lg font-bold text-ink">
              Programs ({programs.length})
            </h2>
            <button
              type="button"
              onClick={openNewProgram}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent text-accent-fg text-sm font-semibold hover:bg-accent-hover min-h-[44px]"
            >
              <Plus className="w-4 h-4" />
              <span>Add Program</span>
            </button>
          </div>

          {showProgramForm && (
            <form
              noValidate
              onSubmit={(e) => void saveProgram(e)}
              className="bg-surface border border-hairline rounded-2xl p-5 md:p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-ink">
                  {editingProgramId ? 'Edit Programme' : 'New Programme Schedule'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowProgramForm(false)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-ink-muted hover:bg-subtle"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-ink mb-1.5">
                    Category *
                  </label>
                  <select
                    value={programForm.category}
                    onChange={(e) => {
                      const nextCat = e.target.value as ProgramCategory;
                      setProgramForm({
                        ...programForm,
                        category: nextCat,
                        speakerRole:
                          nextCat === 'Fellowship'
                            ? 'Hun Hmangtu'
                            : programForm.speakerRole === 'Hun Hmangtu'
                              ? 'Thuhriltu'
                              : programForm.speakerRole || 'Thuhriltu',
                      });
                    }}
                    className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                  >
                    <option value="Inkhawm">Inkhawm</option>
                    <option value="Fellowship">Fellowship</option>
                  </select>
                </div>

                {programForm.category === 'Inkhawm' && (
                  <div>
                    <label className="block text-sm font-semibold text-ink mb-1.5">
                      Programme Hming (Optional)
                    </label>
                    <input
                      type="text"
                      value={programForm.title}
                      onChange={(e) =>
                        setProgramForm({ ...programForm, title: e.target.value })
                      }
                      placeholder="e.g. KṬP Inkhawm"
                      className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-semibold text-ink mb-1.5">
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
                    className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-ink mb-1.5">
                    Date *
                  </label>
                  <select
                    value={customDateMode ? '__custom__' : programForm.date}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === '__custom__') {
                        setCustomDateMode(true);
                      } else {
                        setCustomDateMode(false);
                        setProgramForm({ ...programForm, date: val });
                      }
                    }}
                    className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                  >
                    <option value="">-- Select Date --</option>
                    {dateDropdownOptions.map((dStr) => (
                      <option key={dStr} value={dStr}>
                        {dStr}
                      </option>
                    ))}
                    <option value="__custom__">Custom date...</option>
                  </select>
                  {customDateMode && (
                    <input
                      type="text"
                      value={programForm.date}
                      onChange={(e) =>
                        setProgramForm({ ...programForm, date: e.target.value })
                      }
                      placeholder="e.g. Pathianni, 7 Dec 2026"
                      className="mt-2 w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                    />
                  )}
                </div>

                {programForm.category === 'Inkhawm' && (
                  <div>
                    <label className="block text-sm font-semibold text-ink mb-1.5">
                      Time
                    </label>
                    <select
                      value={customTimeMode ? '__custom__' : programForm.time}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === '__custom__') {
                          setCustomTimeMode(true);
                        } else {
                          setCustomTimeMode(false);
                          setProgramForm({ ...programForm, time: val });
                        }
                      }}
                      className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                    >
                      <option value="">-- Select Time --</option>
                      {PROGRAM_TIME_OPTIONS.map((tStr) => (
                        <option key={tStr} value={tStr}>
                          {tStr}
                        </option>
                      ))}
                      <option value="__custom__">Custom time...</option>
                    </select>
                    {customTimeMode && (
                      <input
                        type="text"
                        value={programForm.time}
                        onChange={(e) =>
                          setProgramForm({ ...programForm, time: e.target.value })
                        }
                        placeholder="e.g. 7:00 PM"
                        className="mt-2 w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                      />
                    )}
                  </div>
                )}

                <div>
                  <label className="block text-sm font-semibold text-ink mb-1.5">
                    Venue
                  </label>
                  <input
                    type="text"
                    value={programForm.venue}
                    onChange={(e) => setProgramForm({ ...programForm, venue: e.target.value })}
                    placeholder="e.g. Biak In / Hall"
                    className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                  />
                </div>
              </div>

              {programForm.category === 'Fellowship' ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-ink mb-1.5">
                        Hruaitu
                      </label>
                      <input
                        type="text"
                        value={programForm.hruaitu}
                        onChange={(e) =>
                          setProgramForm({ ...programForm, hruaitu: e.target.value })
                        }
                        className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-ink mb-1.5">
                        Tantu
                      </label>
                      <input
                        type="text"
                        value={programForm.tantu}
                        onChange={(e) =>
                          setProgramForm({ ...programForm, tantu: e.target.value })
                        }
                        className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-ink mb-1.5">
                        Tawngtairual
                      </label>
                      <input
                        type="text"
                        value={programForm.tawngtairual}
                        onChange={(e) =>
                          setProgramForm({
                            ...programForm,
                            tawngtairual: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-ink mb-1.5">
                        Hun Hmangtu
                      </label>
                      <input
                        type="text"
                        value={programForm.thusawitu}
                        onChange={(e) =>
                          setProgramForm({ ...programForm, thusawitu: e.target.value })
                        }
                        className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-ink mb-1.5">
                      Thupui
                    </label>
                    <input
                      type="text"
                      value={programForm.thupui}
                      onChange={(e) =>
                        setProgramForm({ ...programForm, thupui: e.target.value })
                      }
                      className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-ink mb-1.5">
                        Hruaitu
                      </label>
                      <input
                        type="text"
                        value={programForm.hruaitu}
                        onChange={(e) =>
                          setProgramForm({ ...programForm, hruaitu: e.target.value })
                        }
                        className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-ink mb-1.5">
                        Tantu
                      </label>
                      <input
                        type="text"
                        value={programForm.tantu}
                        onChange={(e) =>
                          setProgramForm({ ...programForm, tantu: e.target.value })
                        }
                        className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-ink mb-1.5">
                        Speaker Role Label
                      </label>
                      <input
                        type="text"
                        value={programForm.speakerRole}
                        onChange={(e) =>
                          setProgramForm({ ...programForm, speakerRole: e.target.value })
                        }
                        placeholder="e.g. Thuhriltu / Sharing"
                        className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-ink mb-1.5">
                        Thuhriltu
                      </label>
                      <input
                        type="text"
                        value={programForm.thusawitu}
                        onChange={(e) =>
                          setProgramForm({ ...programForm, thusawitu: e.target.value })
                        }
                        className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-ink mb-1.5">
                        Thupui
                      </label>
                      <input
                        type="text"
                        value={programForm.thupui}
                        onChange={(e) =>
                          setProgramForm({ ...programForm, thupui: e.target.value })
                        }
                        className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-ink mb-1.5">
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
                        className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-ink mb-1.5">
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
                        className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                      />
                    </div>
                  </div>

                  {/* Chanvo dang Builder */}
                  <div className="space-y-2.5 pt-2">
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-semibold text-ink">
                        Chanvo dang
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setProgramForm({
                            ...programForm,
                            extraChanvos: [...programForm.extraChanvos, { role: '', name: '' }],
                          })
                        }
                        className="text-xs font-semibold text-accent hover:text-accent-soft inline-flex items-center gap-1 min-h-[36px]"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Chanvo</span>
                      </button>
                    </div>

                    {programForm.extraChanvos.map((ec, idx) => (
                      <div key={idx} className="flex flex-col sm:flex-row gap-2 sm:items-center">
                        <input
                          type="text"
                          placeholder="Role (e.g. Thawhlawm Khawntu)"
                          value={ec.role}
                          onChange={(e) => {
                            const updated = [...programForm.extraChanvos];
                            updated[idx] = { ...updated[idx], role: e.target.value };
                            setProgramForm({ ...programForm, extraChanvos: updated });
                          }}
                          className="flex-1 rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink min-h-[42px]"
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
                          className="flex-1 rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink min-h-[42px]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const updated = programForm.extraChanvos.filter((_, i) => i !== idx);
                            setProgramForm({ ...programForm, extraChanvos: updated });
                          }}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 self-end sm:self-auto"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              )}

              <div>
                <label className="block text-sm font-semibold text-ink mb-1.5">
                  Note Pawimawh
                </label>
                <textarea
                  rows={2}
                  value={programForm.notePawimawh}
                  onChange={(e) =>
                    setProgramForm({ ...programForm, notePawimawh: e.target.value })
                  }
                  className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink"
                />
              </div>

              <label className="inline-flex items-center gap-2.5 cursor-pointer select-none min-h-[40px]">
                <input
                  type="checkbox"
                  checked={programForm.featured}
                  onChange={(e) =>
                    setProgramForm({ ...programForm, featured: e.target.checked })
                  }
                  className="w-4 h-4 accent-[var(--bear-primary)] rounded"
                />
                <span className="text-sm font-semibold text-ink">
                  Feature on Home Dashboard
                </span>
              </label>

              {programFormError && (
                <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 px-4 py-3 text-xs text-red-700 dark:text-red-300">
                  {programFormError}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowProgramForm(false)}
                  className="px-4 py-2.5 rounded-xl border border-hairline text-sm font-semibold text-ink-muted min-h-[44px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-accent text-accent-fg text-sm font-semibold hover:bg-accent-hover min-h-[44px] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingProgramId ? 'Update Programme' : 'Save Programme'}
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {programs.map((p) => {
              const displayLabel =
                p.title?.trim() || p.thupui?.trim() || `${p.category} · ${p.date}`;
              return (
                <div
                  key={p.id}
                  className="bg-surface border border-hairline rounded-2xl p-4 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-xs text-ink-muted tabular-nums">
                      {p.category} · {p.date}{' '}
                      {p.time && !p.category.toLowerCase().includes('fellowship')
                        ? `· ${p.time}`
                        : ''}
                      {p.featured ? ' · Featured' : ''}
                    </p>
                    <h3 className="text-sm md:text-base font-bold text-ink truncate">
                      {displayLabel}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditProgram(p)}
                      className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-hairline text-accent hover:bg-subtle"
                      aria-label={`Edit ${displayLabel}`}
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    {renderDeleteButton('programs', p.id)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. HRUAITUTE */}
      {activeTab === 'hruaitute' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-ink">
              Hruaitute ({hruaitute.length})
            </h2>
            <button
              type="button"
              onClick={openNewLeader}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent text-accent-fg text-sm font-semibold hover:bg-accent-hover min-h-[44px]"
            >
              <Plus className="w-4 h-4" />
              <span>Add Leader</span>
            </button>
          </div>

          {showLeaderForm && (
            <form
              onSubmit={(e) => void saveLeader(e)}
              className="bg-surface border border-hairline rounded-2xl p-5 md:p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-ink">
                  {editingLeaderId ? 'Edit Leader' : 'New Leader'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowLeaderForm(false)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-ink-muted hover:bg-subtle"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-ink mb-1.5">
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
                    className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                  >
                    <option value="Branch">Branch (OB)</option>
                    <option value="Branch Committee">Branch Committee</option>
                    <option value="Group">Group</option>
                  </select>
                </div>

                {leaderForm.section === 'Group' && (
                  <div>
                    <label className="block text-sm font-semibold text-ink mb-1.5">
                      Group Name *
                    </label>
                    <select
                      value={leaderForm.groupName}
                      onChange={(e) =>
                        setLeaderForm({ ...leaderForm, groupName: e.target.value })
                      }
                      className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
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
                  <label className="block text-sm font-semibold text-ink mb-1.5">
                    Sort Order
                  </label>
                  <input
                    type="number"
                    value={leaderForm.sortOrder}
                    onChange={(e) =>
                      setLeaderForm({ ...leaderForm, sortOrder: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-ink mb-1.5">
                    Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={leaderForm.name}
                    onChange={(e) => setLeaderForm({ ...leaderForm, name: e.target.value })}
                    className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-ink mb-1.5">
                    Role *
                  </label>
                  <input
                    type="text"
                    required
                    value={leaderForm.role}
                    onChange={(e) => setLeaderForm({ ...leaderForm, role: e.target.value })}
                    placeholder="e.g. Leader / Secretary"
                    className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-ink mb-1.5">
                    Sub-Committee Role (Optional)
                  </label>
                  <input
                    type="text"
                    value={leaderForm.subCommitteeRole}
                    onChange={(e) =>
                      setLeaderForm({ ...leaderForm, subCommitteeRole: e.target.value })
                    }
                    className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-ink mb-1.5">
                    Phone Number (Optional)
                  </label>
                  <input
                    type="tel"
                    value={leaderForm.phone}
                    onChange={(e) => setLeaderForm({ ...leaderForm, phone: e.target.value })}
                    placeholder="e.g. 9862000000"
                    className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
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
                  className="px-4 py-2.5 rounded-xl border border-hairline text-sm font-semibold text-ink-muted min-h-[44px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-accent text-accent-fg text-sm font-semibold hover:bg-accent-hover min-h-[44px] disabled:opacity-60"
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
                className="bg-surface border border-hairline rounded-2xl p-4 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-xs text-ink-muted">
                    {normalizeHruaituSection(l.section)}
                    {l.groupName ? ` · ${normalizeGroupName(l.groupName)}` : ''} · #{l.sortOrder ?? 0}
                  </p>
                  <h3 className="text-sm md:text-base font-bold text-ink truncate">
                    {l.name} — <span className="font-medium text-ink-muted">{l.role}</span>
                  </h3>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditLeader(l)}
                    className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-hairline text-accent hover:bg-subtle"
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
            <h2 className="text-lg font-bold text-ink">
              Nun Tuihalte Tan ({nunTuihalteTan.length})
            </h2>
            <button
              type="button"
              onClick={openNewCare}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent text-accent-fg text-sm font-semibold hover:bg-accent-hover min-h-[44px]"
            >
              <Plus className="w-4 h-4" />
              <span>Add Contact</span>
            </button>
          </div>

          {showCareForm && (
            <form
              onSubmit={(e) => void saveCare(e)}
              className="bg-surface border border-hairline rounded-2xl p-5 md:p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-ink">
                  {editingCareId ? 'Edit Contact' : 'New Nun Tuihalte Tan Contact'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowCareForm(false)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-ink-muted hover:bg-subtle"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-ink mb-1.5">
                    Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={careForm.name}
                    onChange={(e) => setCareForm({ ...careForm, name: e.target.value })}
                    className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-ink mb-1.5">
                    Role *
                  </label>
                  <input
                    type="text"
                    required
                    value={careForm.role}
                    onChange={(e) => setCareForm({ ...careForm, role: e.target.value })}
                    className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-ink mb-1.5">
                    Phone Number (Optional)
                  </label>
                  <input
                    type="tel"
                    value={careForm.phone}
                    onChange={(e) => setCareForm({ ...careForm, phone: e.target.value })}
                    className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold text-ink mb-1.5">
                    Note (Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={careForm.note}
                    onChange={(e) => setCareForm({ ...careForm, note: e.target.value })}
                    className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-ink mb-1.5">
                    Sort Order
                  </label>
                  <input
                    type="number"
                    value={careForm.sortOrder}
                    onChange={(e) =>
                      setCareForm({ ...careForm, sortOrder: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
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
                  className="px-4 py-2.5 rounded-xl border border-hairline text-sm font-semibold text-ink-muted min-h-[44px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-accent text-accent-fg text-sm font-semibold hover:bg-accent-hover min-h-[44px] disabled:opacity-60"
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
                className="bg-surface border border-hairline rounded-2xl p-4 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-xs text-ink-muted">
                    {c.role} · #{c.sortOrder ?? 0}
                  </p>
                  <h3 className="text-sm md:text-base font-bold text-ink truncate">
                    {c.name}
                  </h3>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditCare(c)}
                    className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-hairline text-accent hover:bg-subtle"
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

      {/* 5B. MISSIONARIES */}
      {activeTab === 'missionaries' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-heading text-lg font-bold text-ink">
              Missionary-te ({missionaries.length})
            </h2>
            <button
              type="button"
              onClick={openNewMissionary}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent text-accent-fg text-sm font-semibold hover:bg-accent-hover min-h-[44px]"
            >
              <Plus className="w-4 h-4" />
              <span>Add Missionary</span>
            </button>
          </div>

          {showMissionaryForm && (
            <form
              onSubmit={saveMissionary}
              className="bg-surface border border-hairline rounded-2xl p-5 md:p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-base font-bold text-ink">
                  {editingMissionaryId ? 'Edit Missionary' : 'Add Missionary'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowMissionaryForm(false)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-ink-muted hover:bg-subtle"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-ink mb-1.5">
                    Hming (Name) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Tv. Lalremruata"
                    value={missionaryForm.name}
                    onChange={(e) =>
                      setMissionaryForm({ ...missionaryForm, name: e.target.value })
                    }
                    className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-ink mb-1.5">
                    KṬP Group *
                  </label>
                  <select
                    value={missionaryForm.groupName}
                    onChange={(e) =>
                      setMissionaryForm({ ...missionaryForm, groupName: e.target.value })
                    }
                    className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                  >
                    {KTP_GROUPS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-ink mb-1.5">
                    Missionary-a chhuah kum *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 2022"
                    value={missionaryForm.chhuahKum}
                    onChange={(e) =>
                      setMissionaryForm({ ...missionaryForm, chhuahKum: e.target.value })
                    }
                    className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-ink mb-1.5">
                    Awm mekna hmun *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Jharkhand Field"
                    value={missionaryForm.awmMeknaHmun}
                    onChange={(e) =>
                      setMissionaryForm({ ...missionaryForm, awmMeknaHmun: e.target.value })
                    }
                    className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-ink mb-1.5">
                    Sort Order
                  </label>
                  <input
                    type="number"
                    value={missionaryForm.sortOrder}
                    onChange={(e) =>
                      setMissionaryForm({
                        ...missionaryForm,
                        sortOrder: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-ink mb-1.5">
                  Chawimawina / Thuziak (Optional)
                </label>
                <textarea
                  rows={3}
                  placeholder="Rawngbawlna chungchang emaw chawimawina thu..."
                  value={missionaryForm.note}
                  onChange={(e) =>
                    setMissionaryForm({ ...missionaryForm, note: e.target.value })
                  }
                  className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink"
                />
              </div>

              <PhotoAttachmentField
                value={missionaryForm.photoUrl}
                onChange={(url) => setMissionaryForm({ ...missionaryForm, photoUrl: url })}
                folder="missionaries"
                label="Thlalak (Photo - Optional)"
              />

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowMissionaryForm(false)}
                  className="px-4 py-2.5 rounded-xl border border-hairline text-sm font-semibold text-ink-muted min-h-[44px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-accent text-accent-fg text-sm font-semibold hover:bg-accent-hover min-h-[44px] disabled:opacity-60"
                >
                  {saving
                    ? 'Saving...'
                    : editingMissionaryId
                      ? 'Update Missionary'
                      : 'Save Missionary'}
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {missionaries.map((m) => (
              <div
                key={m.id}
                className="bg-surface border border-hairline rounded-2xl p-4 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-xs text-ink-muted">
                    {m.groupName} · Kum {m.chhuahKum} · {m.awmMeknaHmun} · #{m.sortOrder ?? 0}
                  </p>
                  <h3 className="text-sm md:text-base font-bold text-ink truncate">
                    {m.name}
                  </h3>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditMissionary(m)}
                    className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-hairline text-accent hover:bg-subtle"
                    aria-label={`Edit ${m.name}`}
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  {renderDeleteButton('missionaries', m.id)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. MEMBER DINHMUN (PER-GROUP -> AUTO-AGGREGATED TO DASHBOARD) */}
      {activeTab === 'group_stats' && (() => {
        const totals = KTP_GROUPS.reduce(
          (acc, gName) => {
            const g = groupDinhmunDraft[gName];
            if (!g) return acc;
            return {
              mipa: acc.mipa + (g.mipa || 0),
              hmeichhia: acc.hmeichhia + (g.hmeichhia || 0),
              boralMipa: acc.boralMipa + (g.boralMipa || 0),
              boralHmeichhia: acc.boralHmeichhia + (g.boralHmeichhia || 0),
              inneiMipa: acc.inneiMipa + (g.inneiMipa || 0),
              inneiHmeichhia: acc.inneiHmeichhia + (g.inneiHmeichhia || 0),
              inneiBiakInHawng: acc.inneiBiakInHawng + (g.inneiBiakInHawng || 0),
              inneiHmunDang: acc.inneiHmunDang + (g.inneiHmunDang || 0),
            };
          },
          {
            mipa: 0,
            hmeichhia: 0,
            boralMipa: 0,
            boralHmeichhia: 0,
            inneiMipa: 0,
            inneiHmeichhia: 0,
            inneiBiakInHawng: 0,
            inneiHmunDang: 0,
          }
        );
        const branchMemberSum = totals.mipa + totals.hmeichhia;
        const branchBoralSum = totals.boralMipa + totals.boralHmeichhia;
        const branchInneiGenderSum = totals.inneiMipa + totals.inneiHmeichhia;
        const branchInneiPlaceSum = totals.inneiBiakInHawng + totals.inneiHmunDang;
        const branchInneiSum =
          branchInneiGenderSum > 0 ? branchInneiGenderSum : branchInneiPlaceSum;

        return (
          <form
            onSubmit={(e) => void saveMemberDinhmun(e)}
            className="space-y-5"
          >
            <div className="bg-surface border border-hairline rounded-2xl p-5 md:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-ink">Member Dinhmun</h2>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Group hrang hrangte dinhmun update hian Dashboard (Branch dinhmun) hi a lo in-update nghal zel ang.
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-accent text-accent-fg text-sm font-semibold hover:bg-accent-hover min-h-[44px] disabled:opacity-60 shrink-0"
                >
                  <Save className="w-4 h-4" />
                  <span>{saving ? 'Saving...' : 'Save All Groups'}</span>
                </button>
              </div>

              {/* Live Branch Pum Preview */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-divider">
                <div className="rounded-xl bg-subtle border border-hairline px-4 py-3">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs font-semibold text-accent-soft">Branch Member Zat</span>
                    <span className="text-xl font-extrabold text-ink tabular-nums">
                      {branchMemberSum}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-ink-muted tabular-nums">
                    Mipa: {totals.mipa} · Hmeichhia: {totals.hmeichhia}
                  </p>
                </div>
                <div className="rounded-xl bg-subtle border border-hairline px-4 py-3">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs font-semibold text-accent-soft">Branch Boral Zat</span>
                    <span className="text-xl font-extrabold text-ink tabular-nums">
                      {branchBoralSum}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-ink-muted tabular-nums">
                    Mipa: {totals.boralMipa} · Hmeichhia: {totals.boralHmeichhia}
                  </p>
                </div>
                <div className="rounded-xl bg-subtle border border-hairline px-4 py-3">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs font-semibold text-accent-soft">Branch Innei Zat</span>
                    <span className="text-xl font-extrabold text-ink tabular-nums">
                      {branchInneiSum}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-ink-muted tabular-nums">
                    Mipa: {totals.inneiMipa} · Hmeichhia: {totals.inneiHmeichhia} | Biak in: {totals.inneiBiakInHawng} · Hmun dang: {totals.inneiHmunDang}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {KTP_GROUPS.map((groupName) => {
                const g = groupDinhmunDraft[groupName] || {
                  mipa: 0,
                  hmeichhia: 0,
                  boralMipa: 0,
                  boralHmeichhia: 0,
                  inneiMipa: 0,
                  inneiHmeichhia: 0,
                  inneiBiakInHawng: 0,
                  inneiHmunDang: 0,
                };
                const gMemberTotal = (g.mipa || 0) + (g.hmeichhia || 0);
                const gBoralTotal = (g.boralMipa || 0) + (g.boralHmeichhia || 0);
                const gInneiGender = (g.inneiMipa || 0) + (g.inneiHmeichhia || 0);
                const gInneiPlace = (g.inneiBiakInHawng || 0) + (g.inneiHmunDang || 0);

                return (
                  <div
                    key={groupName}
                    className="bg-surface border border-hairline rounded-2xl p-5 space-y-4"
                  >
                    <div className="flex items-center justify-between border-b border-divider pb-3">
                      <h3 className="text-base font-extrabold text-ink">{groupName}</h3>
                      <span className="text-xs font-semibold text-accent-soft tabular-nums">
                        Total: {gMemberTotal}
                      </span>
                    </div>

                    {/* Member awm zat */}
                    <div className="rounded-xl border border-hairline bg-canvas p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-ink">Member awm zat</span>
                        <span className="text-xs font-semibold text-accent-soft tabular-nums">
                          {gMemberTotal}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-ink-muted mb-1">
                            Mipa
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={g.mipa}
                            onChange={(e) => updateGroupField(groupName, 'mipa', e.target.value)}
                            className="w-full rounded-xl border border-hairline bg-surface px-3 py-2 text-sm font-semibold text-ink tabular-nums min-h-[42px]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-ink-muted mb-1">
                            Hmeichhia
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={g.hmeichhia}
                            onChange={(e) =>
                              updateGroupField(groupName, 'hmeichhia', e.target.value)
                            }
                            className="w-full rounded-xl border border-hairline bg-surface px-3 py-2 text-sm font-semibold text-ink tabular-nums min-h-[42px]"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Member boral zat */}
                    <div className="rounded-xl border border-hairline bg-canvas p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-ink">Member boral zat</span>
                        <span className="text-xs font-semibold text-accent-soft tabular-nums">
                          {gBoralTotal}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-ink-muted mb-1">
                            Mipa
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={g.boralMipa}
                            onChange={(e) =>
                              updateGroupField(groupName, 'boralMipa', e.target.value)
                            }
                            className="w-full rounded-xl border border-hairline bg-surface px-3 py-2 text-sm font-semibold text-ink tabular-nums min-h-[42px]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-ink-muted mb-1">
                            Hmeichhia
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={g.boralHmeichhia}
                            onChange={(e) =>
                              updateGroupField(groupName, 'boralHmeichhia', e.target.value)
                            }
                            className="w-full rounded-xl border border-hairline bg-surface px-3 py-2 text-sm font-semibold text-ink tabular-nums min-h-[42px]"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Innei zat */}
                    <div className="rounded-xl border border-hairline bg-canvas p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-ink">Innei zat</span>
                        <span className="text-xs font-semibold text-accent-soft tabular-nums">
                          {gInneiGender > 0 ? gInneiGender : gInneiPlace}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-ink-muted mb-1">
                            Mipa
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={g.inneiMipa}
                            onChange={(e) =>
                              updateGroupField(groupName, 'inneiMipa', e.target.value)
                            }
                            className="w-full rounded-xl border border-hairline bg-surface px-3 py-2 text-sm font-semibold text-ink tabular-nums min-h-[42px]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-ink-muted mb-1">
                            Hmeichhia
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={g.inneiHmeichhia}
                            onChange={(e) =>
                              updateGroupField(groupName, 'inneiHmeichhia', e.target.value)
                            }
                            className="w-full rounded-xl border border-hairline bg-surface px-3 py-2 text-sm font-semibold text-ink tabular-nums min-h-[42px]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-ink-muted mb-1">
                            Biak in hawng
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={g.inneiBiakInHawng}
                            onChange={(e) =>
                              updateGroupField(groupName, 'inneiBiakInHawng', e.target.value)
                            }
                            className="w-full rounded-xl border border-hairline bg-surface px-3 py-2 text-sm font-semibold text-ink tabular-nums min-h-[42px]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-ink-muted mb-1">
                            Hmun dang
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={g.inneiHmunDang}
                            onChange={(e) =>
                              updateGroupField(groupName, 'inneiHmunDang', e.target.value)
                            }
                            className="w-full rounded-xl border border-hairline bg-surface px-3 py-2 text-sm font-semibold text-ink tabular-nums min-h-[42px]"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </form>
        );
      })()}

      {/* 7. AUTHORIZED ADMINS */}
      {activeTab === 'authorized_admins' && (
        <div className="space-y-5">
          <div className="bg-surface border border-hairline rounded-2xl p-5 md:p-6">
            <h2 className="text-lg font-bold text-ink">Add Authorized Admin</h2>
            <p className="mt-1 text-xs text-ink-muted">
              Super Admin: <strong className="text-ink">{SUPER_ADMIN_EMAIL}</strong>
            </p>

            <form
              onSubmit={(e) => void addAuthorizedAdmin(e)}
              className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3 items-end"
            >
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Google Email *
                </label>
                <input
                  type="email"
                  required
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="name@gmail.com"
                  className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Label / Role
                </label>
                <input
                  type="text"
                  value={adminLabel}
                  onChange={(e) => setAdminLabel(e.target.value)}
                  placeholder="e.g. Branch Secretary"
                  className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink min-h-[44px]"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-accent text-accent-fg text-sm font-semibold hover:bg-accent-hover min-h-[44px] disabled:opacity-60"
              >
                <Plus className="w-4 h-4" />
                <span>Authorize Email</span>
              </button>
            </form>
          </div>

          <div className="space-y-3">
            <div className="bg-subtle border border-hairline rounded-2xl p-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-accent-soft">Super Admin</p>
                <p className="text-sm font-bold text-ink">{SUPER_ADMIN_EMAIL}</p>
              </div>
              <span className="text-xs font-medium text-ink-muted">Protected</span>
            </div>

            {authorizedAdmins.map((admin) => (
              <div
                key={admin.id}
                className="bg-surface border border-hairline rounded-2xl p-4 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-xs text-ink-muted">{admin.label || 'Authorized Admin'}</p>
                  <p className="text-sm font-bold text-ink truncate">{admin.email}</p>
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
