import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, onSnapshot } from 'firebase/firestore';
import { auth, db, logFirestoreSnapshotError, OperationType } from '../lib/firebase';
import {
  AuthorizedAdminDoc,
  GroupNewsDoc,
  HruaituDoc,
  NoticeDoc,
  NunTuihalteTanDoc,
  ProgramDoc,
  SUPER_ADMIN_EMAIL,
  timestampToMillis,
} from '../types/ktp';

interface KtpDataContextValue {
  notices: NoticeDoc[];
  groupNews: GroupNewsDoc[];
  programs: ProgramDoc[];
  hruaitute: HruaituDoc[];
  nunTuihalteTan: NunTuihalteTanDoc[];
  authorizedAdmins: AuthorizedAdminDoc[];
  loading: boolean;
  dataError: string | null;
  user: User | null;
  authReady: boolean;
  isAuthorizedAdmin: boolean;
  isSuperAdmin: boolean;
}

const KtpDataContext = createContext<KtpDataContextValue | undefined>(undefined);

export const KtpDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [notices, setNotices] = useState<NoticeDoc[]>([]);
  const [groupNews, setGroupNews] = useState<GroupNewsDoc[]>([]);
  const [programs, setPrograms] = useState<ProgramDoc[]>([]);
  const [hruaitute, setHruaitute] = useState<HruaituDoc[]>([]);
  const [nunTuihalteTan, setNunTuihalteTan] = useState<NunTuihalteTanDoc[]>([]);
  const [authorizedAdmins, setAuthorizedAdmins] = useState<AuthorizedAdminDoc[]>([]);
  const [loadedFlags, setLoadedFlags] = useState({
    notices: false,
    groupNews: false,
    programs: false,
    hruaitute: false,
    nunTuihalteTan: false,
  });
  const [dataError, setDataError] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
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
        setNotices(rows);
        setLoadedFlags((prev) => ({ ...prev, notices: true }));
      },
      (error) => {
        const info = logFirestoreSnapshotError(error, OperationType.LIST, 'notices');
        setDataError(`Unable to load Branch Thu Thar (${info.error}).`);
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
          return {
            id: d.id,
            title: String(data.title ?? ''),
            category: String(data.category ?? 'Inkhawm'),
            date: String(data.date ?? ''),
            time: data.time ? String(data.time) : '',
            venue: data.venue ? String(data.venue) : '',
            hruaitu: data.hruaitu ? String(data.hruaitu) : '',
            tantu: data.tantu ? String(data.tantu) : '',
            speakerRole: data.speakerRole ? String(data.speakerRole) : '',
            thusawitu: data.thusawitu ? String(data.thusawitu) : '',
            thupui: data.thupui ? String(data.thupui) : '',
            miHlatePualaTawngtai: data.miHlatePualaTawngtai
              ? String(data.miHlatePualaTawngtai)
              : '',
            bibleChhiarRualHruaitu: data.bibleChhiarRualHruaitu
              ? String(data.bibleChhiarRualHruaitu)
              : '',
            specialItem: data.specialItem ? String(data.specialItem) : '',
            extraChanvos: data.extraChanvos,
            notePawimawh: data.notePawimawh ? String(data.notePawimawh) : '',
            featured: Boolean(data.featured),
            sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : Number(data.sortOrder ?? 999),
          };
        });
        rows.sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));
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
            sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : Number(data.sortOrder ?? 999),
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
            sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : Number(data.sortOrder ?? 999),
          };
        });
        rows.sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));
        setNunTuihalteTan(rows);
        setLoadedFlags((prev) => ({ ...prev, nunTuihalteTan: true }));
      },
      (error) => {
        const info = logFirestoreSnapshotError(error, OperationType.LIST, 'nun_tuihalte_tan');
        setDataError(`Unable to load Nun tuihalte tan (${info.error}).`);
        setLoadedFlags((prev) => ({ ...prev, nunTuihalteTan: true }));
      }
    );

    return () => {
      unsubNotices();
      unsubGroupNews();
      unsubPrograms();
      unsubHruaitute();
      unsubNunTuihalte();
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
        // Non-admins may not have read access to authorized_admins; log cleanly without breaking the app
        logFirestoreSnapshotError(error, OperationType.LIST, 'authorized_admins');
      }
    );

    return () => unsubAdmins();
  }, [authReady, user]);

  const userEmail = (user?.email ?? '').trim().toLowerCase();
  const isSuperAdmin = Boolean(user && user.emailVerified !== false && userEmail === SUPER_ADMIN_EMAIL.toLowerCase());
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
      authorizedAdmins,
      loading,
      dataError,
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
      authorizedAdmins,
      loading,
      dataError,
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
