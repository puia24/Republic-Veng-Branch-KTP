import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { getRedirectResult, onAuthStateChanged, User } from 'firebase/auth';
import { collection, doc, getDoc, onSnapshot } from 'firebase/firestore';
import { auth, db, logFirestoreSnapshotError, OperationType } from '../lib/firebase';
import {
  AuthorizedAdminDoc,
  BranchDinhmunDoc,
  GroupMemberDinhmunDoc,
  GroupNewsDoc,
  HruaituDoc,
  KTP_GROUPS,
  MissionaryDoc,
  normalizeExtraChanvos,
  normalizeGroupName,
  NoticeDoc,
  NunTuihalteTanDoc,
  ProgramDoc,
  SUPER_ADMIN_EMAIL,
  timestampToMillis,
} from '../types/ktp';
import { useSettings } from './SettingsContext';

const DEFAULT_GROUP_DINHMUN: GroupMemberDinhmunDoc[] = KTP_GROUPS.map((groupName, idx) => ({
  id: groupName.toLowerCase().split(' ')[0],
  groupName,
  mipa: 0,
  hmeichhia: 0,
  boralMipa: 0,
  boralHmeichhia: 0,
  inneiMipa: 0,
  inneiHmeichhia: 0,
  inneiBiakInHawng: 0,
  inneiHmunDang: 0,
  sortOrder: idx + 1,
}));

const DEFAULT_BRANCH_DINHMUN: BranchDinhmunDoc = {
  mipa: 0,
  hmeichhia: 0,
  boralMipa: 0,
  boralHmeichhia: 0,
  inneiMipa: 0,
  inneiHmeichhia: 0,
  inneiBiakInHawng: 0,
  inneiHmunDang: 0,
};

interface KtpDataContextValue {
  notices: NoticeDoc[];
  groupNews: GroupNewsDoc[];
  programs: ProgramDoc[];
  hruaitute: HruaituDoc[];
  nunTuihalteTan: NunTuihalteTanDoc[];
  missionaries: MissionaryDoc[];
  groupMemberDinhmun: GroupMemberDinhmunDoc[];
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
  const [missionaries, setMissionaries] = useState<MissionaryDoc[]>([]);
  const [groupMemberDinhmun, setGroupMemberDinhmun] =
    useState<GroupMemberDinhmunDoc[]>(DEFAULT_GROUP_DINHMUN);
  const [legacyBranchDinhmun, setLegacyBranchDinhmun] =
    useState<BranchDinhmunDoc>(DEFAULT_BRANCH_DINHMUN);
  const [hasGroupDinhmunDocs, setHasGroupDinhmunDocs] = useState(false);
  const [authorizedAdmins, setAuthorizedAdmins] = useState<AuthorizedAdminDoc[]>([]);
  const [loadedFlags, setLoadedFlags] = useState({
    notices: false,
    groupNews: false,
    programs: false,
    hruaitute: false,
    nunTuihalteTan: false,
    missionaries: false,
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
              void sendNotifRef.current('Branch News · KṬP Republic Veng', n.title);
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
              void sendNotifRef.current(`${normGroup || 'Group News'} · KṬP Republic Veng`, g.title);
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
                'Inkhawm Hun Ruat · KṬP Republic Veng',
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
        const docMap = new Map<string, GroupMemberDinhmunDoc>();
        snap.docs.forEach((d) => {
          if (d.id === 'branch_dinhmun') return;
          const data = d.data();
          const normalized = normalizeGroupName(String(data.groupName ?? d.id));
          if (!KTP_GROUPS.includes(normalized as (typeof KTP_GROUPS)[number])) return;
          docMap.set(normalized, {
            id: d.id,
            groupName: normalized,
            mipa: Math.max(0, Number(data.mipa ?? 0) || 0),
            hmeichhia: Math.max(0, Number(data.hmeichhia ?? 0) || 0),
            boralMipa: Math.max(0, Number(data.boralMipa ?? 0) || 0),
            boralHmeichhia: Math.max(0, Number(data.boralHmeichhia ?? 0) || 0),
            inneiMipa: Math.max(0, Number(data.inneiMipa ?? 0) || 0),
            inneiHmeichhia: Math.max(0, Number(data.inneiHmeichhia ?? 0) || 0),
            inneiBiakInHawng: Math.max(0, Number(data.inneiBiakInHawng ?? 0) || 0),
            inneiHmunDang: Math.max(0, Number(data.inneiHmunDang ?? 0) || 0),
            sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : undefined,
            updatedAt: data.updatedAt,
          });
        });

        const hasPerGroup = KTP_GROUPS.some((gName) => docMap.has(gName));
        setHasGroupDinhmunDocs(hasPerGroup);

        const merged: GroupMemberDinhmunDoc[] = KTP_GROUPS.map((groupName, idx) => {
          const found = docMap.get(groupName);
          if (found) return { ...found, sortOrder: found.sortOrder ?? idx + 1 };
          return {
            id: groupName.toLowerCase().split(' ')[0],
            groupName,
            mipa: 0,
            hmeichhia: 0,
            boralMipa: 0,
            boralHmeichhia: 0,
            inneiMipa: 0,
            inneiHmeichhia: 0,
            inneiBiakInHawng: 0,
            inneiHmunDang: 0,
            sortOrder: idx + 1,
          };
        });
        setGroupMemberDinhmun(merged);

        const legacyDoc = snap.docs.find((d) => d.id === 'branch_dinhmun');
        if (legacyDoc) {
          const data = legacyDoc.data();
          setLegacyBranchDinhmun({
            mipa: Math.max(0, Number(data.mipa ?? 0) || 0),
            hmeichhia: Math.max(0, Number(data.hmeichhia ?? 0) || 0),
            boralMipa: Math.max(0, Number(data.boralMipa ?? data.boralZat ?? 0) || 0),
            boralHmeichhia: Math.max(0, Number(data.boralHmeichhia ?? 0) || 0),
            inneiMipa: Math.max(0, Number(data.inneiMipa ?? 0) || 0),
            inneiHmeichhia: Math.max(0, Number(data.inneiHmeichhia ?? 0) || 0),
            inneiBiakInHawng: Math.max(0, Number(data.inneiBiakInHawng ?? 0) || 0),
            inneiHmunDang: Math.max(0, Number(data.inneiHmunDang ?? 0) || 0),
            updatedAt: data.updatedAt,
          });
        }
      },
      (error) => {
        logFirestoreSnapshotError(error, OperationType.LIST, 'group_stats');
      }
    );

    const unsubMissionaries = onSnapshot(
      collection(db, 'missionaries'),
      (snap) => {
        const rows: MissionaryDoc[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name ?? ''),
            groupName: String(data.groupName ?? ''),
            chhuahKum: String(data.chhuahKum ?? ''),
            awmMeknaHmun: String(data.awmMeknaHmun ?? ''),
            note: data.note ? String(data.note) : '',
            photoUrl: data.photoUrl ? String(data.photoUrl) : undefined,
            sortOrder:
              typeof data.sortOrder === 'number'
                ? data.sortOrder
                : Number(data.sortOrder ?? 999),
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
          };
        });
        rows.sort((a, b) => {
          const orderDiff = (a.sortOrder ?? 999) - (b.sortOrder ?? 999);
          if (orderDiff !== 0) return orderDiff;
          return a.name.localeCompare(b.name);
        });
        setMissionaries(rows);
        setLoadedFlags((prev) => ({ ...prev, missionaries: true }));
      },
      (error) => {
        logFirestoreSnapshotError(error, OperationType.LIST, 'missionaries');
        setLoadedFlags((prev) => ({ ...prev, missionaries: true }));
      }
    );

    return () => {
      unsubNotices();
      unsubGroupNews();
      unsubPrograms();
      unsubHruaitute();
      unsubNunTuihalte();
      unsubBranchDinhmun();
      unsubMissionaries();
    };
  }, []);

  const userEmail = (user?.email ?? '').trim().toLowerCase();
  const isSuperAdmin = Boolean(
    user && user.emailVerified !== false && userEmail === SUPER_ADMIN_EMAIL.toLowerCase()
  );

  useEffect(() => {
    if (!authReady || !user || !userEmail) {
      setAuthorizedAdmins([]);
      return;
    }

    let cancelled = false;
    let unsubAdmins: (() => void) | null = null;

    const attachAdminList = () => {
      unsubAdmins = onSnapshot(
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
    };

    if (isSuperAdmin) {
      attachAdminList();
    } else {
      void getDoc(doc(db, 'authorized_admins', userEmail))
        .then((snap) => {
          if (cancelled) return;
          if (snap.exists()) {
            attachAdminList();
          } else {
            setAuthorizedAdmins([]);
          }
        })
        .catch(() => {
          if (!cancelled) setAuthorizedAdmins([]);
        });
    }

    return () => {
      cancelled = true;
      if (unsubAdmins) unsubAdmins();
    };
  }, [authReady, user, userEmail, isSuperAdmin]);

  const isAuthorizedAdmin = useMemo(() => {
    if (!user || !userEmail) return false;
    if (isSuperAdmin) return true;
    return authorizedAdmins.some((admin) => admin.email.trim().toLowerCase() === userEmail);
  }, [user, userEmail, isSuperAdmin, authorizedAdmins]);

  const branchDinhmun = useMemo<BranchDinhmunDoc>(() => {
    if (!hasGroupDinhmunDocs) {
      return legacyBranchDinhmun;
    }
    return groupMemberDinhmun.reduce<BranchDinhmunDoc>(
      (acc, g) => ({
        mipa: acc.mipa + (g.mipa || 0),
        hmeichhia: acc.hmeichhia + (g.hmeichhia || 0),
        boralMipa: acc.boralMipa + (g.boralMipa || 0),
        boralHmeichhia: acc.boralHmeichhia + (g.boralHmeichhia || 0),
        inneiMipa: acc.inneiMipa + (g.inneiMipa || 0),
        inneiHmeichhia: acc.inneiHmeichhia + (g.inneiHmeichhia || 0),
        inneiBiakInHawng: acc.inneiBiakInHawng + (g.inneiBiakInHawng || 0),
        inneiHmunDang: acc.inneiHmunDang + (g.inneiHmunDang || 0),
      }),
      { ...DEFAULT_BRANCH_DINHMUN }
    );
  }, [hasGroupDinhmunDocs, groupMemberDinhmun, legacyBranchDinhmun]);

  const loading = !(
    loadedFlags.notices &&
    loadedFlags.groupNews &&
    loadedFlags.programs &&
    loadedFlags.hruaitute &&
    loadedFlags.nunTuihalteTan &&
    loadedFlags.missionaries
  );

  const value = useMemo<KtpDataContextValue>(
    () => ({
      notices,
      groupNews,
      programs,
      hruaitute,
      nunTuihalteTan,
      missionaries,
      groupMemberDinhmun,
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
      missionaries,
      groupMemberDinhmun,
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
