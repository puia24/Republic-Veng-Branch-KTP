import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { getRedirectResult, onAuthStateChanged, User } from 'firebase/auth';
import { collection, onSnapshot } from 'firebase/firestore';
import { auth, db, logFirestoreSnapshotError, OperationType } from '../lib/firebase';
import {
  AuthorizedAdminDoc,
  BranchDinhmunDoc,
  GroupNewsDoc,
  HruaituDoc,
  normalizeExtraChanvos,
  normalizeGroupName,
  NoticeDoc,
  NunTuihalteTanDoc,
  ProgramDoc,
  SUPER_ADMIN_EMAIL,
  timestampToMillis,
} from '../types/ktp';
import { useSettings } from './SettingsContext';

const DEFAULT_BRANCH_DINHMUN: BranchDinhmunDoc = {
  mipa: 0,
  hmeichhia: 0,
  boralZat: 0,
  inneiBiakInHawng: 0,
  inneiHmunDang: 0,
};

interface KtpDataContextValue {
  notices: NoticeDoc[];
  groupNews: GroupNewsDoc[];
  programs: ProgramDoc[];
  hruaitute: HruaituDoc[];
  nunTuihalteTan: NunTuihalteTanDoc[];
  branchDinhmun: BranchDinhmunDoc;
  authorizedAdmins: AuthorizedAdminDoc[];
  loading: boolean;
  dataError: string | null;
  authError: string | null;
  clearAuthError: () => void;
  user: User | null;
  authReady: boolean;
  isAuthorizedAdmin: boolean;
  isSuperAdmin: boolean;
}

const KtpDataContext = createContext<KtpDataContextValue | undefined>(undefined);

export const KtpDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { notifications, sendLocalNotification } = useSettings();
  const notifRef = useRef(notifications);
  notifRef.current = notifications;
  const sendNotifRef = useRef(sendLocalNotification);
  sendNotifRef.current = sendLocalNotification;

  const [notices, setNotices] = useState<NoticeDoc[]>([]);
  const [groupNews, setGroupNews] = useState<GroupNewsDoc[]>([]);
  const [programs, setPrograms] = useState<ProgramDoc[]>([]);
  const [hruaitute, setHruaitute] = useState<HruaituDoc[]>([]);
  const [nunTuihalteTan, setNunTuihalteTan] = useState<NunTuihalteTanDoc[]>([]);
  const [branchDinhmun, setBranchDinhmun] = useState<BranchDinhmunDoc>(DEFAULT_BRANCH_DINHMUN);
  const [authorizedAdmins, setAuthorizedAdmins] = useState<AuthorizedAdminDoc[]>([]);
  const [loadedFlags, setLoadedFlags] = useState({
    notices: false,
    groupNews: false,
    programs: false,
    hruaitute: false,
    nunTuihalteTan: false,
  });
  const [dataError, setDataError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const seenNoticeIds = useRef<Set<string> | null>(null);
  const seenGroupNewsIds = useRef<Set<string> | null>(null);
  const seenProgramIds = useRef<Set<string> | null>(null);

  useEffect(() => {
    void getRedirectResult(auth).catch((err) => {
      const code = (err as { code?: string })?.code;
      const msg = err instanceof Error ? err.message : String(err);
      setAuthError(code ? `${code}: ${msg}` : msg);
    });

    const unsubAuth = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) setAuthError(null);
      setAuthReady(true);
    });
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    const unsubNotices = onSnapshot(
      collection(db, 'notices'),
      (snap) => {
        const rows: NoticeDoc[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: String(data.title ?? ''),
            date: String(data.date ?? ''),
            description: String(data.description ?? ''),
            photoUrl: data.photoUrl ? String(data.photoUrl) : undefined,
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
          };
        });
        rows.sort((a, b) => {
          const diff = timestampToMillis(b.createdAt) - timestampToMillis(a.createdAt);
          if (diff !== 0) return diff;
          return timestampToMillis(b.date) - timestampToMillis(a.date);
        });

        if (seenNoticeIds.current === null) {
          seenNoticeIds.current = new Set(rows.map((r) => r.id));
        } else {
          const newlyAdded = rows.filter((r) => !seenNoticeIds.current!.has(r.id));
          newlyAdded.forEach((n) => {
            seenNoticeIds.current!.add(n.id);
            if (notifRef.current.enabled && notifRef.current.branchNews) {
              void sendNotifRef.current('Branch News · RVB KTP', n.title);
            }
          });
        }

        setNotices(rows);
        setLoadedFlags((prev) => ({ ...prev, notices: true }));
      },
      (error) => {
        const info = logFirestoreSnapshotError(error, OperationType.LIST, 'notices');
        setDataError(`Unable to load Branch News (${info.error}).`);
        setLoadedFlags((prev) => ({ ...prev, notices: true }));
      }
    );

    const unsubGroupNews = onSnapshot(
      collection(db, 'group_news'),
      (snap) => {
        const rows: GroupNewsDoc[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            groupName: String(data.groupName ?? ''),
            title: String(data.title ?? ''),
            date: String(data.date ?? ''),
            description: String(data.description ?? ''),
            photoUrl: data.photoUrl ? String(data.photoUrl) : undefined,
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
          };
        });
        rows.sort((a, b) => {
          const diff = timestampToMillis(b.createdAt) - timestampToMillis(a.createdAt);
          if (diff !== 0) return diff;
          return timestampToMillis(b.date) - timestampToMillis(a.date);
        });

        if (seenGroupNewsIds.current === null) {
          seenGroupNewsIds.current = new Set(rows.map((r) => r.id));
        } else {
          const newlyAdded = rows.filter((r) => !seenGroupNewsIds.current!.has(r.id));
          newlyAdded.forEach((g) => {
            seenGroupNewsIds.current!.add(g.id);
            const normGroup = normalizeGroupName(g.groupName);
            const fav = notifRef.current.favoriteGroup;
            if (
              notifRef.current.enabled &&
              notifRef.current.groupNews &&
              (fav === 'All' || fav === normGroup)
            ) {
              void sendNotifRef.current(`${normGroup || 'Group News'} · RVB KTP`, g.title);
            }
          });
        }

        setGroupNews(rows);
        setLoadedFlags((prev) => ({ ...prev, groupNews: true }));
      },
      (error) => {
        const info = logFirestoreSnapshotError(error, OperationType.LIST, 'group_news');
        setDataError(`Unable to load Group News (${info.error}).`);
        setLoadedFlags((prev) => ({ ...prev, groupNews: true }));
      }
    );

    const unsubPrograms = onSnapshot(
      collection(db, 'programs'),
      (snap) => {
        const rows: ProgramDoc[] = snap.docs.map((d) => {
          const data = d.data();
          const normalizedExtra = normalizeExtraChanvos(data.extraChanvos);
          const fallbackTawngtairual = normalizedExtra.find(
            (ec) => ec.role.trim().toLowerCase() === 'tawngtairual'
          )?.name;

          return {
            id: d.id,
            title: String(data.title ?? ''),
            category: String(data.category ?? 'Inkhawm'),
            date: String(data.date ?? ''),
            time: data.time ? String(data.time) : '',
            venue: data.venue ? String(data.venue) : '',
            hruaitu: data.hruaitu ? String(data.hruaitu) : '',
            tantu: data.tantu ? String(data.tantu) : '',
            tawngtairual: data.tawngtairual
              ? String(data.tawngtairual)
              : fallbackTawngtairual || '',
            speakerRole: data.speakerRole ? String(data.speakerRole) : '',
            thusawitu: data.thusawitu ? String(data.thusawitu) : '',
            thupui: data.thupui ? String(data.thupui) : '',
            miHlatePualaTawngtai: data.miHlatePualaTawngtai
              ? String(data.miHlatePualaTawngtai)
              : '',
            bibleChhiarRualHruaitu: data.bibleChhiarRualHruaitu
              ? String(data.bibleChhiarRualHruaitu)
              : '',
            extraChanvos: data.extraChanvos,
            notePawimawh: data.notePawimawh ? String(data.notePawimawh) : '',
            featured: Boolean(data.featured),
            sortOrder:
              typeof data.sortOrder === 'number'
                ? data.sortOrder
                : Number(data.sortOrder ?? 999),
          };
        });
        rows.sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));

        if (seenProgramIds.current === null) {
          seenProgramIds.current = new Set(rows.map((r) => r.id));
        } else {
          const newlyAdded = rows.filter((r) => !seenProgramIds.current!.has(r.id));
          newlyAdded.forEach((p) => {
            seenProgramIds.current!.add(p.id);
            if (notifRef.current.enabled && notifRef.current.programs) {
              void sendNotifRef.current(
                'Inkhawm Hun Ruat · RVB KTP',
                p.title || `${p.category} · ${p.date}`
              );
            }
          });
        }

        setPrograms(rows);
        setLoadedFlags((prev) => ({ ...prev, programs: true }));
      },
      (error) => {
        const info = logFirestoreSnapshotError(error, OperationType.LIST, 'programs');
        setDataError(`Unable to load Inkhawm Hun Ruat (${info.error}).`);
        setLoadedFlags((prev) => ({ ...prev, programs: true }));
      }
    );

    const unsubHruaitute = onSnapshot(
      collection(db, 'hruaitute'),
      (snap) => {
        const rows: HruaituDoc[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            section: String(data.section ?? 'Branch'),
            groupName: data.groupName ? String(data.groupName) : '',
            name: String(data.name ?? ''),
            role: String(data.role ?? ''),
            subCommitteeRole: data.subCommitteeRole ? String(data.subCommitteeRole) : '',
            phone: data.phone ? String(data.phone) : '',
            photoUrl: data.photoUrl ? String(data.photoUrl) : undefined,
            sortOrder:
              typeof data.sortOrder === 'number'
                ? data.sortOrder
                : Number(data.sortOrder ?? 999),
          };
        });
        rows.sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));
        setHruaitute(rows);
        setLoadedFlags((prev) => ({ ...prev, hruaitute: true }));
      },
      (error) => {
        const info = logFirestoreSnapshotError(error, OperationType.LIST, 'hruaitute');
        setDataError(`Unable to load Hruaitute (${info.error}).`);
        setLoadedFlags((prev) => ({ ...prev, hruaitute: true }));
      }
    );

    const unsubNunTuihalte = onSnapshot(
      collection(db, 'nun_tuihalte_tan'),
      (snap) => {
        const rows: NunTuihalteTanDoc[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name ?? ''),
            role: String(data.role ?? ''),
            phone: data.phone ? String(data.phone) : '',
            note: data.note ? String(data.note) : '',
            photoUrl: data.photoUrl ? String(data.photoUrl) : undefined,
            sortOrder:
              typeof data.sortOrder === 'number'
                ? data.sortOrder
                : Number(data.sortOrder ?? 999),
          };
        });
        rows.sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));
        setNunTuihalteTan(rows);
        setLoadedFlags((prev) => ({ ...prev, nunTuihalteTan: true }));
      },
      (error) => {
        const info = logFirestoreSnapshotError(error, OperationType.LIST, 'nun_tuihalte_tan');
        setDataError(`Unable to load Nun Tuihalte Tan (${info.error}).`);
        setLoadedFlags((prev) => ({ ...prev, nunTuihalteTan: true }));
      }
    );

    const unsubBranchDinhmun = onSnapshot(
      collection(db, 'group_stats'),
      (snap) => {
        const summaryDoc = snap.docs.find((d) => d.id === 'branch_dinhmun');
        if (summaryDoc) {
          const data = summaryDoc.data();
          setBranchDinhmun({
            mipa: Math.max(0, Number(data.mipa ?? 0) || 0),
            hmeichhia: Math.max(0, Number(data.hmeichhia ?? 0) || 0),
            boralZat: Math.max(0, Number(data.boralZat ?? 0) || 0),
            inneiBiakInHawng: Math.max(0, Number(data.inneiBiakInHawng ?? 0) || 0),
            inneiHmunDang: Math.max(0, Number(data.inneiHmunDang ?? 0) || 0),
            updatedAt: data.updatedAt,
          });
          return;
        }

        // Fallback: aggregate legacy group documents if branch_dinhmun has not been saved yet
        let mipaSum = 0;
        let hmeichhiaSum = 0;
        snap.docs.forEach((d) => {
          const data = d.data();
          mipaSum += Math.max(0, Number(data.mipa ?? 0) || 0);
          hmeichhiaSum += Math.max(0, Number(data.hmeichhia ?? 0) || 0);
        });
        setBranchDinhmun({
          mipa: mipaSum,
          hmeichhia: hmeichhiaSum,
          boralZat: 0,
          inneiBiakInHawng: 0,
          inneiHmunDang: 0,
        });
      },
      (error) => {
        // Gracefully keep defaults if group_stats collection isn't readable under existing rules
        logFirestoreSnapshotError(error, OperationType.LIST, 'group_stats');
      }
    );

    return () => {
      unsubNotices();
      unsubGroupNews();
      unsubPrograms();
      unsubHruaitute();
      unsubNunTuihalte();
      unsubBranchDinhmun();
    };
  }, []);

  useEffect(() => {
    if (!authReady || !user) {
      setAuthorizedAdmins([]);
      return;
    }

    const unsubAdmins = onSnapshot(
      collection(db, 'authorized_admins'),
      (snap) => {
        const rows: AuthorizedAdminDoc[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            email: String(data.email ?? '').trim(),
            label: data.label ? String(data.label) : '',
          };
        });
        setAuthorizedAdmins(rows);
      },
      (error) => {
        logFirestoreSnapshotError(error, OperationType.LIST, 'authorized_admins');
      }
    );

    return () => unsubAdmins();
  }, [authReady, user]);

  const userEmail = (user?.email ?? '').trim().toLowerCase();
  const isSuperAdmin = Boolean(
    user && user.emailVerified !== false && userEmail === SUPER_ADMIN_EMAIL.toLowerCase()
  );
  const isAuthorizedAdmin = useMemo(() => {
    if (!user || !userEmail) return false;
    if (isSuperAdmin) return true;
    return authorizedAdmins.some((admin) => admin.email.trim().toLowerCase() === userEmail);
  }, [user, userEmail, isSuperAdmin, authorizedAdmins]);

  const loading = !(
    loadedFlags.notices &&
    loadedFlags.groupNews &&
    loadedFlags.programs &&
    loadedFlags.hruaitute &&
    loadedFlags.nunTuihalteTan
  );

  const value = useMemo<KtpDataContextValue>(
    () => ({
      notices,
      groupNews,
      programs,
      hruaitute,
      nunTuihalteTan,
      branchDinhmun,
      authorizedAdmins,
      loading,
      dataError,
      authError,
      clearAuthError,
      user,
      authReady,
      isAuthorizedAdmin,
      isSuperAdmin,
    }),
    [
      notices,
      groupNews,
      programs,
      hruaitute,
      nunTuihalteTan,
      branchDinhmun,
      authorizedAdmins,
      loading,
      dataError,
      authError,
      clearAuthError,
      user,
      authReady,
      isAuthorizedAdmin,
      isSuperAdmin,
    ]
  );

  return <KtpDataContext.Provider value={value}>{children}</KtpDataContext.Provider>;
};

export function useKtpData(): KtpDataContextValue {
  const ctx = useContext(KtpDataContext);
  if (!ctx) throw new Error('useKtpData must be used inside KtpDataProvider');
  return ctx;
}
