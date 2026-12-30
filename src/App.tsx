import { ArrowRightLeft, Check, KeyRound, Loader2, Share2 } from 'lucide-react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import type { User } from 'firebase/auth';
import type { ChangeEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import { AiKeySettingsModal } from './components/AiKeySettingsModal';
import { BackupRestoreModal } from './components/BackupRestoreModal';
import { ClassesView } from './components/ClassesView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExamsView } from './components/ExamsView';
import { GuestPracticeEntryScreen } from './components/GuestPracticeEntryScreen';
import { HomeworkCheckView } from './components/HomeworkCheckView';
import { LandingView } from './components/LandingView';
import { OralCheckAiView } from './components/OralCheckAiView';
import { OverviewView } from './components/OverviewView';
import { ParentMessagesView } from './components/ParentMessagesView';
import { PhysicsLabView } from './components/PhysicsLabView';
import { PhysicsLifeView } from './components/PhysicsLifeView';
import { ReferenceBankView } from './components/ReferenceBankView';
import { SeasonalBackdropParticles } from './components/SeasonalBackdropParticles';
import { Sidebar } from './components/Sidebar';
import { StudentExamView } from './components/StudentExamView';
import { SubmissionAnalyticsView } from './components/SubmissionAnalyticsView';
import { SubmissionDetailView } from './components/SubmissionDetailView';
import { TeacherFeedbackMessagesView } from './components/TeacherFeedbackMessagesView';
import { TeacherQuickThemeSwitches } from './components/TeacherQuickThemeSwitches';
import { TeacherThemeView } from './components/TeacherThemeView';
import { TeacherWorkbookView } from './components/TeacherWorkbookView';
import { TetBlossomBloomOverlay } from './components/TetBlossomBloomOverlay';
import { TheoryReviewView } from './components/TheoryReviewView';
import { AppThemeProvider, useAppTheme } from './contexts/AppThemeContext';
import { auth, buildGoogleProvider, testConnection } from './firebase';
import {
  exportTeacherBackupJson,
  parseBackupJsonFile,
  type BackupSummary,
  type TeacherBackupFile,
} from './services/backupService';
import { migrateLegacyProjectToDefault } from './services/legacyMigrationService';
import {
  ensureStudentProfile,
  ensureTeacherProfileAndSeed,
  extractFriendlyFirestoreError,
  getUserProfile,
  subscribeTeacherClassRosters,
  subscribeTeacherWorkspace,
} from './services/firestoreService';
import { subscribeTeacherReferenceMaterials } from './services/referenceBankService';
import {
  subscribeTeacherExamFeedbacks,
  subscribeTeacherMessages,
} from './services/feedbackChatService';
import {
  getAiKeyDiagnostics,
  setSavedTeacherAiKeys,
} from './services/geminiService';
import { importVatLi12Tap1PackForTeacher } from './data/vatLi12Tap1ReferencePack';
import {
  buildGuestShareUrl,
  readGuestProfile,
  type GuestProfile,
} from './utils/guestMode';
import { parseWorkbookDeepLinkFromLocation } from './utils/workbookParser';
import type {
  ClassRoster,
  Classroom,
  DirectChatMessage,
  Exam,
  ExamFeedback,
  ParentMessage,
  ReferenceMaterial,
  Submission,
  TeacherNavTab,
  WorkbookDeepLinkParams,
} from './types';

type AppRoute = 'landing' | 'teacher' | 'student' | 'guest_entry';
type PortalRole = 'teacher' | 'student';

const ROLE_STORAGE_KEY = 'diem10_session_role';

function readStoredRole(): PortalRole | null {
  try {
    const val = localStorage.getItem(ROLE_STORAGE_KEY);
    return val === 'teacher' || val === 'student' ? val : null;
  } catch {
    return null;
  }
}

function writeStoredRole(role: PortalRole | null): void {
  try {
    if (role) {
      localStorage.setItem(ROLE_STORAGE_KEY, role);
    } else {
      localStorage.removeItem(ROLE_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access issues in restricted contexts
  }
}

function readInitialUrlHints(): {
  examCode?: string;
  studentCode?: string;
  classCode?: string;
  workbookDeepLink: WorkbookDeepLinkParams | null;
  isGuestMode: boolean;
  hasStudentEntryParams: boolean;
} {
  try {
    const params = new URLSearchParams(window.location.search);
    const examCode = params.get('exam') || params.get('examCode') || undefined;
    const studentCode = params.get('studentCode') || undefined;
    const classCode = params.get('classCode') || params.get('class') || undefined;
    const modeParam = (params.get('mode') || '').trim().toLowerCase();
    const isGuestMode = modeParam === 'guest' || modeParam === 'khach';
    const workbookDeepLink = parseWorkbookDeepLinkFromLocation(
      window.location.pathname,
      window.location.search
    );
    const isStudentHomePath = /^\/student\/home\/?$/i.test(window.location.pathname);
    return {
      examCode: examCode?.trim() || undefined,
      studentCode: studentCode?.trim() || undefined,
      classCode: classCode?.trim() || undefined,
      workbookDeepLink,
      isGuestMode,
      hasStudentEntryParams: Boolean(
        isStudentHomePath ||
          workbookDeepLink ||
          classCode?.trim() ||
          examCode?.trim() ||
          studentCode?.trim()
      ),
    };
  } catch {
    return { workbookDeepLink: null, isGuestMode: false, hasStudentEntryParams: false };
  }
}

interface AppShellProps {
  onResolveThemeTeacherId: (teacherId: string | null) => void;
}

function AppShell({ onResolveThemeTeacherId }: AppShellProps) {
  const { effectiveTheme } = useAppTheme();
  const isTet = effectiveTheme === 'tet';
  const [initialHints] = useState(() => readInitialUrlHints());
  const [workbookDeepLink, setWorkbookDeepLink] = useState<WorkbookDeepLinkParams | null>(
    initialHints.workbookDeepLink
  );
  const [guestProfile, setGuestProfile] = useState<GuestProfile | null>(() => readGuestProfile());
  const [isGuestMode, setIsGuestMode] = useState<boolean>(initialHints.isGuestMode);
  const [copiedGuestLink, setCopiedGuestLink] = useState(false);
  const [studentThemeTeacherId, setStudentThemeTeacherId] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [sessionRole, setSessionRole] = useState<PortalRole | null>(() => readStoredRole());
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [route, setRoute] = useState<AppRoute>(() =>
    initialHints.isGuestMode
      ? readGuestProfile()
        ? 'student'
        : 'guest_entry'
      : initialHints.hasStudentEntryParams
        ? 'student'
        : 'landing'
  );
  const [studentExamCode, setStudentExamCode] = useState<string | undefined>(
    initialHints.examCode
  );
  const [studentCodeHint, setStudentCodeHint] = useState<string | undefined>(
    initialHints.studentCode
  );
  const [studentClassCodeHint, setStudentClassCodeHint] = useState<string | undefined>(
    initialHints.classCode
  );
  const [studentInitialPage, setStudentInitialPage] = useState<
    'home' | 'practice' | 'workbook' | 'exam' | 'theory' | 'lab' | 'progress'
  >(() =>
    initialHints.workbookDeepLink
      ? 'workbook'
      : initialHints.isGuestMode
        ? 'practice'
        : 'home'
  );
  const [studentInitialTheoryGrade, setStudentInitialTheoryGrade] = useState<
    '10' | '11' | '12'
  >('12');
  const [activeTab, setActiveTab] = useState<TeacherNavTab>('overview');
  const [selectedExamId, setSelectedExamId] = useState<string | null>(null);
  const [selectedSubmissionId, setSelectedSubmissionId] = useState<string | null>(null);

  // Quick-action signals
  const [openClassModalSignal, setOpenClassModalSignal] = useState(0);
  const [openExamModalSignal, setOpenExamModalSignal] = useState(0);

  // Live Firestore collections for Teacher Workspace
  const [classes, setClasses] = useState<Classroom[]>([]);
  const [teacherRosters, setTeacherRosters] = useState<ClassRoster[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [parentMessages, setParentMessages] = useState<ParentMessage[]>([]);
  const [examFeedbacks, setExamFeedbacks] = useState<ExamFeedback[]>([]);
  const [studentChatMessages, setStudentChatMessages] = useState<DirectChatMessage[]>([]);
  const [referenceMaterials, setReferenceMaterials] = useState<ReferenceMaterial[]>([]);
  const [referencesLoaded, setReferencesLoaded] = useState(false);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);

  // Export / Import JSON backup state
  const backupFileInputRef = useRef<HTMLInputElement | null>(null);
  const [exportingBackup, setExportingBackup] = useState(false);
  const [backupNotice, setBackupNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [pendingBackup, setPendingBackup] = useState<{
    fileName: string;
    payload: TeacherBackupFile;
    summary: BackupSummary;
  } | null>(null);
  const [migratingLegacy, setMigratingLegacy] = useState(false);
  const [legacyMigrationProgress, setLegacyMigrationProgress] = useState('');
  const [showAiKeyModal, setShowAiKeyModal] = useState(false);
  const [aiKeyVersion, setAiKeyVersion] = useState(0);

  const pendingRoleRef = useRef<PortalRole | null>(null);
  const autoImportedUidsRef = useRef<Set<string>>(new Set());
  const routeRef = useRef<AppRoute>(route);
  useEffect(() => {
    routeRef.current = route;
  }, [route]);

  useEffect(() => {
    if (route === 'teacher' && user && sessionRole === 'teacher') {
      onResolveThemeTeacherId(user.uid);
      return;
    }
    if (route === 'student') {
      onResolveThemeTeacherId(
        studentThemeTeacherId ||
          (user && sessionRole === 'teacher' ? user.uid : null)
      );
      return;
    }
    onResolveThemeTeacherId(user && sessionRole === 'teacher' ? user.uid : null);
  }, [route, user, sessionRole, studentThemeTeacherId, onResolveThemeTeacherId]);

  useEffect(() => {
    const clean =
      route === 'teacher' &&
      sessionRole === 'teacher' &&
      activeTab === 'overview' &&
      effectiveTheme === 'default';
    if (clean) {
      document.documentElement.setAttribute('data-overview-clean', 'true');
    } else {
      document.documentElement.removeAttribute('data-overview-clean');
    }
    return () => {
      document.documentElement.removeAttribute('data-overview-clean');
    };
  }, [route, sessionRole, activeTab, effectiveTheme]);

  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        setUser(null);
        setSessionRole(null);
        setAuthReady(true);
        if (routeRef.current === 'teacher') {
          setRoute('landing');
        }
        return;
      }

      setUser(currentUser);
      let resolvedRole = pendingRoleRef.current || readStoredRole();
      pendingRoleRef.current = null;

      if (!resolvedRole) {
        try {
          const profile = await getUserProfile(currentUser.uid);
          resolvedRole = profile?.role || 'teacher';
        } catch {
          resolvedRole = 'teacher';
        }
      }

      writeStoredRole(resolvedRole);
      setSessionRole(resolvedRole);
      setAuthReady(true);

      if (routeRef.current === 'landing') {
        setRoute(resolvedRole === 'student' ? 'student' : 'teacher');
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!authReady || !user || sessionRole !== 'teacher') {
      setClasses([]);
      setTeacherRosters([]);
      setExams([]);
      setSubmissions([]);
      setParentMessages([]);
      setExamFeedbacks([]);
      setStudentChatMessages([]);
      setReferenceMaterials([]);
      setReferencesLoaded(false);
      return;
    }

    let active = true;
    let unsubWorkspace: (() => void) | null = null;
    let unsubRosters: (() => void) | null = null;
    let unsubReferences: (() => void) | null = null;
    let unsubFeedbacks: (() => void) | null = null;
    let unsubChatMessages: (() => void) | null = null;
    setReferencesLoaded(false);

    async function initTeacherData() {
      if (!user) return;
      setWorkspaceLoading(true);
      try {
        try {
          const teacherProfile = await ensureTeacherProfileAndSeed(user);
          if (
            teacherProfile &&
            (typeof teacherProfile.aiGeminiKey === 'string' ||
              typeof teacherProfile.aiGroqKey === 'string')
          ) {
            setSavedTeacherAiKeys({
              ...(typeof teacherProfile.aiGeminiKey === 'string'
                ? { geminiKey: teacherProfile.aiGeminiKey }
                : {}),
              ...(typeof teacherProfile.aiGroqKey === 'string'
                ? { groqKey: teacherProfile.aiGroqKey }
                : {}),
            });
            if (active) setAiKeyVersion((v) => v + 1);
          }
        } catch (seedErr) {
          console.warn('Teacher seed/profile initialization warning:', seedErr);
        }
        if (!active) return;
        unsubWorkspace = subscribeTeacherWorkspace(
          user.uid,
          setClasses,
          setExams,
          setSubmissions,
          setParentMessages
        );
        unsubRosters = subscribeTeacherClassRosters(user.uid, (rows) => {
          if (active) setTeacherRosters(rows);
        });
        unsubReferences = subscribeTeacherReferenceMaterials(user.uid, (mats) => {
          if (!active) return;
          setReferenceMaterials(mats);
          setReferencesLoaded(true);
        });
        unsubFeedbacks = subscribeTeacherExamFeedbacks(user.uid, (rows) => {
          if (active) setExamFeedbacks(rows);
        });
        unsubChatMessages = subscribeTeacherMessages(user.uid, (rows) => {
          if (active) setStudentChatMessages(rows);
        });
      } finally {
        if (active) setWorkspaceLoading(false);
      }
    }

    initTeacherData();

    return () => {
      active = false;
      if (unsubWorkspace) unsubWorkspace();
      if (unsubRosters) unsubRosters();
      if (unsubReferences) unsubReferences();
      if (unsubFeedbacks) unsubFeedbacks();
      if (unsubChatMessages) unsubChatMessages();
    };
  }, [authReady, user, sessionRole]);

  useEffect(() => {
    if (!authReady || !user || sessionRole !== 'teacher' || !referencesLoaded) {
      return;
    }
    const uid = user.uid;
    const storageKey = `diem10_auto_imported_vl12_tap1_${uid}`;
    if (autoImportedUidsRef.current.has(uid)) {
      return;
    }
    try {
      if (localStorage.getItem(storageKey) === '1') {
        autoImportedUidsRef.current.add(uid);
        return;
      }
    } catch {
      // Ignore storage read error
    }

    autoImportedUidsRef.current.add(uid);
    let cancelled = false;

    importVatLi12Tap1PackForTeacher(uid, referenceMaterials)
      .then(() => {
        if (cancelled) return;
        try {
          localStorage.setItem(storageKey, '1');
        } catch {
          // Ignore storage write error
        }
      })
      .catch((err) => {
        console.warn('Auto-import Vật lí 12 Tập 1 warning:', err);
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, user, sessionRole, referencesLoaded, referenceMaterials]);

  const handleTeacherSignIn = async (emailHint?: string) => {
    setAuthLoading(true);
    setAuthError(null);
    pendingRoleRef.current = 'teacher';
    writeStoredRole('teacher');
    try {
      const cred = await signInWithPopup(auth, buildGoogleProvider(emailHint));
      await ensureTeacherProfileAndSeed(cred.user);
      setSessionRole('teacher');
      setRoute('teacher');
    } catch (err) {
      pendingRoleRef.current = null;
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes('popup-closed-by-user')) {
        if (msg.includes('unauthorized-domain')) {
          setAuthError(
            `Tên miền "${window.location.hostname}" chưa được thêm vào Authorized domains trong Firebase Authentication.`
          );
        } else {
          setAuthError('Không thể đăng nhập tài khoản Giáo viên bằng Google. Vui lòng thử lại.');
        }
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleStudentSignIn = async (examCode?: string) => {
    setAuthLoading(true);
    setAuthError(null);
    pendingRoleRef.current = 'student';
    writeStoredRole('student');
    try {
      const cred = await signInWithPopup(auth, buildGoogleProvider());
      await ensureStudentProfile(cred.user);
      setSessionRole('student');
      if (examCode) {
        setStudentExamCode(examCode);
      }
      setStudentInitialPage('home');
      setRoute('student');
      try {
        if (!workbookDeepLink) {
          window.history.replaceState({}, '', '/student/home');
        }
      } catch {
        // ignore history errors in sandboxed iframes
      }
    } catch (err) {
      pendingRoleRef.current = null;
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes('popup-closed-by-user')) {
        if (msg.includes('unauthorized-domain')) {
          setAuthError(
            `Tên miền "${window.location.hostname}" chưa được thêm vào Authorized domains trong Firebase Authentication.`
          );
        } else {
          setAuthError('Không thể đăng nhập tài khoản Học sinh bằng Google. Vui lòng thử lại.');
        }
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    writeStoredRole(null);
    setSessionRole(null);
    setSelectedExamId(null);
    setSelectedSubmissionId(null);
    setActiveTab('overview');
    setRoute('landing');
  };

  const handleOpenSubmission = (submissionId: string) => {
    const found = submissions.find((s) => s.id === submissionId);
    if (found) {
      setSelectedExamId(found.examId);
    }
    setSelectedSubmissionId(submissionId);
    setActiveTab('exams');
  };

  const handleExportBackup = async () => {
    if (!user || exportingBackup) return;
    setExportingBackup(true);
    setBackupNotice(null);
    try {
      const summary = await exportTeacherBackupJson({
        teacherId: user.uid,
        teacherEmail: user.email || undefined,
        classes,
        exams,
        submissions,
        referenceMaterials,
        parentMessages,
      });
      setBackupNotice({
        type: 'success',
        text: `Đã tải file sao lưu JSON (${summary.classCount} lớp, ${summary.studentCount} học sinh, ${summary.examCount} đề thi, ${summary.submissionCount} bài nộp).`,
      });
    } catch (err) {
      setBackupNotice({
        type: 'error',
        text: `Không thể xuất bản sao lưu JSON: ${extractFriendlyFirestoreError(err)}`,
      });
    } finally {
      setExportingBackup(false);
    }
  };

  const handleTriggerImportBackup = () => {
    setBackupNotice(null);
    backupFileInputRef.current?.click();
  };

  const handleBackupFileSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBackupNotice(null);
    try {
      const parsed = await parseBackupJsonFile(file);
      setPendingBackup({
        fileName: file.name,
        payload: parsed.payload,
        summary: parsed.summary,
      });
    } catch (err) {
      setBackupNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể đọc file JSON sao lưu.',
      });
    }
  };

  const handleMigrateLegacyToDiem10Ly = async () => {
    if (!user || migratingLegacy) return;
    setMigratingLegacy(true);
    setLegacyMigrationProgress('Đang kết nối sang dự án cũ...');
    setBackupNotice(null);
    try {
      const res = await migrateLegacyProjectToDefault({
        targetTeacherId: user.uid,
        targetTeacherEmail: user.email || undefined,
        onProgress: setLegacyMigrationProgress,
      });
      const c = res.counts;
      const warnText =
        res.warnings.length > 0
          ? ` (Lưu ý ${res.warnings.length} mục: ${res.warnings[0]})`
          : '';
      setBackupNotice({
        type: 'success',
        text: `Hoàn tất chuyển dữ liệu từ bản cũ (${res.legacyEmail}) sang diem10-ly: ${c.classes} lớp, ${c.students} học sinh, ${c.classRosters} bảng mã lớp, ${c.exams} đề thi, ${c.submissions} bài nộp, ${c.referenceMaterials} học liệu chuẩn AI, ${c.studentJournals} nhật ký HS, ${c.users} hồ sơ.${warnText}`,
      });
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      if (!raw.includes('popup-closed-by-user')) {
        setBackupNotice({
          type: 'error',
          text: `Chuyển dữ liệu chưa thành công: ${extractFriendlyFirestoreError(err)}`,
        });
      }
    } finally {
      setMigratingLegacy(false);
      setLegacyMigrationProgress('');
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F6F8F7] flex flex-col items-center justify-center gap-3">
        <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#E5C665] via-[#C89B2B] to-[#9E7514] text-[#093027] font-serif font-bold text-base flex items-center justify-center shadow-sm">
          10
        </div>
        <div className="text-sm font-medium text-[#4A615A]">Đang khởi tạo 10diemly...</div>
      </div>
    );
  }

  if (route === 'guest_entry') {
    return (
      <GuestPracticeEntryScreen
        initialProfile={guestProfile}
        onEnter={(profile) => {
          setGuestProfile(profile);
          setIsGuestMode(true);
          setStudentInitialPage('practice');
          setRoute('student');
        }}
        onBackToPortal={() => {
          setIsGuestMode(false);
          try {
            const url = new URL(window.location.href);
            url.searchParams.delete('mode');
            window.history.replaceState({}, '', url.pathname + url.search + url.hash);
          } catch {
            // ignore
          }
          setRoute('landing');
        }}
      />
    );
  }

  if (route === 'student') {
    const isTeacherPreview = !isGuestMode && Boolean(user && sessionRole === 'teacher');
    return (
      <StudentExamView
        user={isGuestMode ? null : user}
        initialExamCode={isGuestMode ? undefined : studentExamCode}
        initialStudentCode={isGuestMode ? undefined : studentCodeHint}
        initialClassCode={isGuestMode ? undefined : studentClassCodeHint}
        initialStudentPage={isGuestMode ? 'practice' : studentInitialPage}
        initialTheoryGrade={studentInitialTheoryGrade}
        initialWorkbookDeepLink={isGuestMode ? null : workbookDeepLink}
        onClearWorkbookDeepLink={() => {
          setWorkbookDeepLink(null);
          try {
            window.history.replaceState({}, '', '/');
          } catch {
            // ignore
          }
        }}
        teacherExams={exams}
        teacherClasses={classes}
        teacherReferenceMaterials={referenceMaterials}
        isTeacherPreview={isTeacherPreview}
        isGuestMode={isGuestMode}
        guestProfile={isGuestMode ? guestProfile : null}
        onActiveTeacherIdChange={isGuestMode ? undefined : setStudentThemeTeacherId}
        onExit={() => {
          setStudentInitialPage('home');
          if (isGuestMode) {
            setIsGuestMode(false);
            try {
              const url = new URL(window.location.href);
              url.searchParams.delete('mode');
              window.history.replaceState({}, '', url.pathname + url.search + url.hash);
            } catch {
              // ignore
            }
            setRoute('landing');
            return;
          }
          setRoute(isTeacherPreview ? 'teacher' : 'landing');
        }}
        onSignInRequest={() => handleStudentSignIn(studentExamCode)}
      />
    );
  }

  if (route === 'landing' || !user || sessionRole !== 'teacher') {
    return (
      <LandingView
        user={user}
        userRole={sessionRole}
        authLoading={authLoading}
        onTeacherSignIn={handleTeacherSignIn}
        onStudentSignIn={handleStudentSignIn}
        onEnterTeacherDashboard={() => {
          setIsGuestMode(false);
          setSessionRole('teacher');
          writeStoredRole('teacher');
          setRoute('teacher');
        }}
        onEnterStudentMode={(code, stuCode, clsCode, initialPage, initialTheoryGrade) => {
          setIsGuestMode(false);
          setStudentExamCode(code);
          setStudentCodeHint(stuCode);
          setStudentClassCodeHint(clsCode);
          const nextPage = !initialPage || initialPage === 'exam' ? 'home' : initialPage;
          setStudentInitialPage(nextPage);
          if (initialTheoryGrade) {
            setStudentInitialTheoryGrade(initialTheoryGrade);
          }
          setRoute('student');
          try {
            if (nextPage === 'home' && !workbookDeepLink) {
              window.history.replaceState({}, '', '/student/home');
            }
          } catch {
            // ignore history errors in sandboxed iframes
          }
        }}
        onEnterGuestMode={() => {
          setIsGuestMode(true);
          try {
            const url = new URL(window.location.href);
            url.searchParams.set('mode', 'guest');
            window.history.replaceState({}, '', url.pathname + url.search + url.hash);
          } catch {
            // ignore
          }
          setStudentInitialPage('practice');
          setRoute(guestProfile ? 'student' : 'guest_entry');
        }}
        onSignOut={handleSignOut}
        authError={authError}
      />
    );
  }

  const activeSubmission = selectedSubmissionId
    ? submissions.find((s) => s.id === selectedSubmissionId) || null
    : null;
  const activeSubmissionExam = activeSubmission
    ? exams.find((e) => e.id === activeSubmission.examId)
    : undefined;
  // Re-evaluate key readiness whenever aiKeyVersion changes
  const aiDiagnostics = aiKeyVersion >= 0 ? getAiKeyDiagnostics() : getAiKeyDiagnostics();

  const isOverviewClean = activeTab === 'overview' && effectiveTheme === 'default';
  const unreadStudentFeedbackCount =
    examFeedbacks.filter((f) => !f.readByTeacher).length +
    studentChatMessages.filter((m) => m.senderRole === 'student' && !m.readByTeacher).length;

  return (
    <div
      className={`min-h-screen flex flex-col lg:flex-row transition-colors duration-200 ${
        isOverviewClean ? 'bg-[#F4F7FB] text-slate-900' : 'theme-app-bg text-[#1E1B4B]'
      }`}
    >
      <input
        ref={backupFileInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={(e) => void handleBackupFileSelected(e)}
      />

      <Sidebar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          setSelectedSubmissionId(null);
          if (tab !== 'exams') {
            setSelectedExamId(null);
          }
        }}
        userEmail={user.email || user.displayName || 'Giáo viên'}
        onBackHome={() => setRoute('landing')}
        onSignOut={handleSignOut}
        exportingBackup={exportingBackup}
        onExportBackup={() => void handleExportBackup()}
        onImportBackup={handleTriggerImportBackup}
        unreadStudentFeedbackCount={unreadStudentFeedbackCount}
        forceCleanDashboard={isOverviewClean}
      />

      <main
        className={`relative flex-1 min-w-0 overflow-x-clip ${
          activeTab === 'overview'
            ? 'px-4 sm:px-6 lg:px-8 py-5'
            : 'px-5 sm:px-8 lg:px-10 py-6'
        }`}
      >
        <TetBlossomBloomOverlay
          enabled={isTet}
          hasLeftSidebar
          sidebarOffsetClass="left-0 lg:left-[264px]"
        />
        <div
          className={`relative z-20 mx-auto ${
            activeTab === 'overview' ? 'max-w-[1440px]' : 'max-w-6xl'
          }`}
        >
          {activeTab !== 'overview' && (
          <div
            className={`mb-5 flex flex-wrap items-center justify-between gap-2.5 ${
              isTet
                ? 'px-3 sm:px-4 py-2.5 rounded-2xl bg-[#FFFBF0]/82 border border-[#E7C983]/80 backdrop-blur-[2px] shadow-[0_8px_22px_-16px_rgba(120,24,18,0.3)]'
                : ''
            }`}
          >
            <TeacherQuickThemeSwitches teacherId={user.uid} />
            <div className="flex flex-wrap items-center justify-end gap-2.5">
              {migratingLegacy && legacyMigrationProgress && (
                <span className="text-xs font-medium text-[#78350F] bg-[#FFFBEB] border border-[#FDE68A] px-3 py-1.5 rounded-xl">
                  {legacyMigrationProgress}
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  const url = buildGuestShareUrl();
                  void navigator.clipboard?.writeText(url);
                  setCopiedGuestLink(true);
                  window.setTimeout(() => setCopiedGuestLink(false), 2000);
                }}
                title="Sao chép link /?mode=guest để chia sẻ cho học sinh ngoài lớp luyện tập tự do (không ghi Firestore/Drive)"
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap shadow-2xs ${
                  isTet
                    ? 'tet-btn-secondary'
                    : 'border-teal-200 bg-teal-50 hover:bg-teal-100 text-teal-800'
                }`}
              >
                {copiedGuestLink ? (
                  <Check className={`w-4 h-4 shrink-0 ${isTet ? 'text-[#1D7F5E]' : 'text-teal-700'}`} />
                ) : (
                  <Share2 className={`w-4 h-4 shrink-0 ${isTet ? 'text-[#9F5A0E]' : 'text-teal-700'}`} />
                )}
                <span>{copiedGuestLink ? 'Đã chép link Khách' : 'Link Khách'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAiKeyModal(true)}
                title="Dán trực tiếp khóa Gemini API (AIzaSy...) và Groq dự phòng để chấm bài không bị lỗi 401"
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap shadow-2xs ${
                  isTet
                    ? aiDiagnostics.totalGeminiCount > 0
                      ? 'tet-btn-secondary'
                      : 'bg-[#FEF2F2] hover:bg-[#FEE2E2] border-[#E08A8A] text-[#9B1B1B]'
                    : aiDiagnostics.totalGeminiCount > 0
                      ? 'bg-white hover:bg-[#EFF7F3] border-[#CEDCD6] text-[#0F4C3F]'
                      : 'bg-[#FEF2F2] hover:bg-[#FEE2E2] border-[#FECACA] text-[#B91C1C]'
                }`}
              >
                <KeyRound className="w-4 h-4 shrink-0" />
                <span>Cài đặt khóa AI</span>
                <span
                  className={`text-[11px] font-bold px-1.5 py-0.5 rounded-md ${
                    isTet
                      ? aiDiagnostics.totalGeminiCount > 0
                        ? 'bg-[#FCE8BC] text-[#7D4408]'
                        : 'bg-[#FEE2E2] text-[#991B1B]'
                      : aiDiagnostics.totalGeminiCount > 0
                        ? 'bg-[#E3F2EB] text-[#0F4C3F]'
                        : 'bg-[#FEE2E2] text-[#991B1B]'
                  }`}
                >
                  {aiDiagnostics.totalGeminiCount > 0
                    ? `${aiDiagnostics.totalGeminiCount} khóa`
                    : 'Chưa có khóa'}
                </span>
              </button>
              <button
                type="button"
                disabled={migratingLegacy}
                onClick={() => void handleMigrateLegacyToDiem10Ly()}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold shadow-xs transition-all disabled:opacity-60 cursor-pointer whitespace-nowrap ${
                  isTet
                    ? 'tet-btn-secondary'
                    : 'bg-gradient-to-r from-[#FDE68A] to-[#FBBF24] hover:brightness-95 border border-[#D97706]/50 text-[#451A03]'
                }`}
              >
                {migratingLegacy ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                ) : (
                  <ArrowRightLeft className={`w-4 h-4 shrink-0 ${isTet ? 'text-[#9F5A0E]' : 'text-[#92400E]'}`} />
                )}
                <span>
                  {migratingLegacy
                    ? 'Đang chuyển dữ liệu sang diem10-ly...'
                    : 'Chuyển dữ liệu từ bản cũ sang diem10-ly'}
                </span>
              </button>
            </div>
          </div>
          )}

          {backupNotice && (
            <div
              className={`mb-5 px-4 py-3 rounded-xl border flex items-center justify-between gap-3 text-xs sm:text-sm ${
                backupNotice.type === 'success'
                  ? 'bg-[#EFF7F3] border-[#C5DDD3] text-[#0F4C3F]'
                  : 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
              }`}
            >
              <span className="font-medium">{backupNotice.text}</span>
              <button
                type="button"
                onClick={() => setBackupNotice(null)}
                className="text-xs font-semibold underline shrink-0 cursor-pointer"
              >
                Đóng
              </button>
            </div>
          )}

          {workspaceLoading && classes.length === 0 && exams.length === 0 ? (
            <div className="space-y-4">
              <div className="h-8 w-48 bg-[#E4ECE8] rounded-lg animate-pulse" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-28 bg-white border border-[#DAE5E0] rounded-2xl animate-pulse"
                  />
                ))}
              </div>
            </div>
          ) : activeTab === 'overview' ? (
            <OverviewView
              teacherId={user.uid}
              teacherEmail={user.email || user.displayName || 'Giáo viên'}
              classes={classes}
              rosters={teacherRosters}
              exams={exams}
              submissions={submissions}
              onOpenExam={(examId) => {
                setSelectedExamId(examId);
                setSelectedSubmissionId(null);
                setActiveTab('exams');
              }}
              onOpenSubmission={handleOpenSubmission}
              onQuickCreateClass={() => {
                setActiveTab('classes');
                setOpenClassModalSignal((n) => n + 1);
              }}
              onQuickCreateExam={() => {
                setActiveTab('exams');
                setSelectedExamId(null);
                setSelectedSubmissionId(null);
                setOpenExamModalSignal((n) => n + 1);
              }}
              onOpenStudentMode={() => {
                setStudentExamCode(exams[0]?.examCode);
                setStudentInitialPage('home');
                setRoute('student');
              }}
              onOpenTheoryReview={() => setActiveTab('theory_review')}
              onOpenParentMessages={() => setActiveTab('messages')}
              onOpenFeedback={() => setActiveTab('student_feedback')}
              onCopyGuestLink={() => {
                const url = buildGuestShareUrl();
                void navigator.clipboard?.writeText(url);
                setCopiedGuestLink(true);
                window.setTimeout(() => setCopiedGuestLink(false), 2000);
              }}
              copiedGuestLink={copiedGuestLink}
              onOpenAiKeySettings={() => setShowAiKeyModal(true)}
              aiKeyCount={aiDiagnostics.totalGeminiCount}
              onMigrateLegacy={() => void handleMigrateLegacyToDiem10Ly()}
              migratingLegacy={migratingLegacy}
              legacyMigrationProgress={legacyMigrationProgress}
              unreadNotificationCount={unreadStudentFeedbackCount}
              exportingBackup={exportingBackup}
              onExportBackup={() => void handleExportBackup()}
              onImportBackup={handleTriggerImportBackup}
            />
          ) : activeTab === 'classes' ? (
            <ClassesView
              teacherId={user.uid}
              classes={classes}
              submissions={submissions}
              exams={exams}
              onOpenSubmission={handleOpenSubmission}
              onOpenAiKeySettings={() => setShowAiKeyModal(true)}
              openCreateModalSignal={openClassModalSignal}
              onConsumeCreateSignal={() => setOpenClassModalSignal(0)}
            />
          ) : activeTab === 'insights' ? (
            <SubmissionAnalyticsView
              teacherId={user.uid}
              classes={classes}
              exams={exams}
              submissions={submissions}
              onOpenSubmission={handleOpenSubmission}
              onOpenExam={(examId) => {
                setSelectedExamId(examId);
                setSelectedSubmissionId(null);
                setActiveTab('exams');
              }}
              onOpenAiKeySettings={() => setShowAiKeyModal(true)}
            />
          ) : activeTab === 'homework_check' ? (
            <HomeworkCheckView
              teacherId={user.uid}
              classes={classes}
              parentMessages={parentMessages}
              onOpenParentMessagesTab={() => setActiveTab('messages')}
              onQuickCreateClass={() => {
                setActiveTab('classes');
                setOpenClassModalSignal((n) => n + 1);
              }}
            />
          ) : activeTab === 'oral_ai_check' ? (
            <OralCheckAiView
              teacherId={user.uid}
              classes={classes}
              exams={exams}
              parentMessages={parentMessages}
              onOpenParentMessagesTab={() => setActiveTab('messages')}
            />
          ) : activeTab === 'exams' ? (
            activeSubmission ? (
              <SubmissionDetailView
                teacherId={user.uid}
                submission={activeSubmission}
                exam={activeSubmissionExam}
                allExamSubmissions={submissions.filter(
                  (s) => s.examId === activeSubmission.examId
                )}
                onOpenAiKeySettings={() => setShowAiKeyModal(true)}
                onBack={() => setSelectedSubmissionId(null)}
              />
            ) : (
              <ExamsView
                teacherId={user.uid}
                classes={classes}
                exams={exams}
                submissions={submissions}
                parentMessages={parentMessages}
                referenceMaterials={referenceMaterials}
                selectedExamId={selectedExamId}
                onSelectExam={(id) => {
                  setSelectedExamId(id);
                  setSelectedSubmissionId(null);
                }}
                onSelectSubmission={handleOpenSubmission}
                openCreateModalSignal={openExamModalSignal}
                onOpenAiKeySettings={() => setShowAiKeyModal(true)}
              />
            )
          ) : activeTab === 'workbook_assign' ? (
            <TeacherWorkbookView
              teacherId={user.uid}
              classes={classes}
              rosters={teacherRosters}
            />
          ) : activeTab === 'reference_bank' ? (
            <ReferenceBankView
              teacherId={user.uid}
              materials={referenceMaterials}
              exams={exams}
              classes={classes}
            />
          ) : activeTab === 'theory_review' ? (
            <TheoryReviewView
              referenceMaterials={referenceMaterials}
              roleLabel="teacher"
            />
          ) : activeTab === 'lab_sim' ? (
            <PhysicsLabView
              roleLabel="teacher"
              teacherId={user.uid}
              onOpenAiKeySettings={() => setShowAiKeyModal(true)}
            />
          ) : activeTab === 'physics_life' ? (
            <PhysicsLifeView
              roleLabel="teacher"
              teacherId={user.uid}
            />
          ) : activeTab === 'student_feedback' ? (
            <TeacherFeedbackMessagesView
              teacherId={user.uid}
              teacherName={user.displayName || user.email?.split('@')[0] || 'Giáo viên'}
              feedbacks={examFeedbacks}
              messages={studentChatMessages}
              submissions={submissions}
              exams={exams}
              onOpenSubmission={handleOpenSubmission}
            />
          ) : activeTab === 'themes' ? (
            <TeacherThemeView teacherId={user.uid} />
          ) : (
            <ParentMessagesView
              teacherId={user.uid}
              messages={parentMessages}
              submissions={submissions}
              exams={exams}
            />
          )}
        </div>
      </main>

      {pendingBackup && (
        <BackupRestoreModal
          teacherId={user.uid}
          fileName={pendingBackup.fileName}
          payload={pendingBackup.payload}
          summary={pendingBackup.summary}
          exporting={exportingBackup}
          onExportNow={() => void handleExportBackup()}
          onChooseAnotherFile={handleTriggerImportBackup}
          onClose={() => setPendingBackup(null)}
        />
      )}

      {showAiKeyModal && (
        <AiKeySettingsModal
          teacherId={user.uid}
          onClose={() => setShowAiKeyModal(false)}
          onSaved={() => setAiKeyVersion((v) => v + 1)}
        />
      )}
    </div>
  );
}

export default function App() {
  const [activeThemeTeacherId, setActiveThemeTeacherId] = useState<string | null>(null);

  return (
    <ErrorBoundary>
      <AppThemeProvider activeTeacherId={activeThemeTeacherId}>
        <SeasonalBackdropParticles />
        <AppShell onResolveThemeTeacherId={setActiveThemeTeacherId} />
      </AppThemeProvider>
    </ErrorBoundary>
  );
}
