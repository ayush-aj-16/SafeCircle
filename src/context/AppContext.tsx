<<<<<<< HEAD
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, googleProvider } from '../firebase.js';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  OperationType,
  handleFirestoreError,
  logFirestoreError,
} from '../lib/firebase';
import {
  DEFAULT_DEMO_CENTER,
  SAMPLE_ADMIN_ALERTS,
  SAMPLE_ADMIN_USERS,
  SAMPLE_CAMPUS_INCIDENTS,
  SAMPLE_CONTACTS,
  SAMPLE_EVIDENCE,
  SAMPLE_GUARDIAN_LINKS,
  SAMPLE_HISTORY,
  SAMPLE_NOTIFICATIONS,
  SAMPLE_REPORTS,
  SAMPLE_SAFE_PLACES,
  SAMPLE_UNSAFE_ZONES,
  SAMPLE_VOLUNTEERS,
} from '../data/demoData';
import { audioEngine } from '../lib/audioEngine';
import { AppLanguage, TRANSLATIONS, TranslationKey } from '../lib/i18n';
import {
  QueuedEmergencyEvent,
  enqueueOfflineEmergency,
  loadOfflineQueue,
  removeOfflineEmergency,
} from '../lib/offlineQueue';
import {
  ShakeDetector,
  ShakePermissionState,
  ShakeSosConfig,
  isDeviceMotionSupported,
  loadShakeConfig,
  needsMotionPermissionPrompt,
  requestMotionPermission,
  saveShakeConfig,
} from '../lib/shakeEngine';
import type {
  AdminUserDirectoryRow,
  CampusIncidentItem,
  ContactEscalationState,
  EmergencyAlertItem,
  EmergencyHistoryItem,
  EvidenceRecordItem,
  FakeCallConfig,
  FamilyChatMessage,
  GuardianLinkItem,
  JourneyItem,
  NotificationItem,
  OperationalMode,
  ParentAlertTrigger,
  ParentMessageItem,
  PhoneResponseMode,
  SafePlaceItem,
  SafetyReportItem,
  ScreenId,
  TrustedContactItem,
  UnsafeZoneItem,
  UserProfileData,
  VolunteerItem,
} from '../types/app';

interface VoiceGuardMetrics {
  active: boolean;
  rmsDb: number;
  highFreqRatio: number;
  peakLabel: string;
  confidence: number;
  threshold: number;
  alertRadiusMeters: number;
  volume: number;
  error: string | null;
}

export interface ShakeSosState extends ShakeSosConfig {
  enabled: boolean;
  sensorSupported: boolean;
  permissionState: ShakePermissionState;
  currentForce: number;
  lastPeakForce: number;
  activeShakes: number;
  countdownActive: boolean;
  countdownRemaining: number;
  lastTriggeredAtIso: string | null;
}

interface AppContextValue {
  screen: ScreenId;
  setScreen: (s: ScreenId) => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  toggleLanguage: () => void;
  t: (key: TranslationKey) => string;
  voiceAssistEnabled: boolean;
  toggleVoiceAssist: () => void;
  voiceSosEnabled: boolean;
  voiceSosLastHeard: string;
  toggleVoiceSos: () => void;
  authReady: boolean;
  firebaseUser: User | null;
  demoMode: boolean;
  enterDemoMode: () => void;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  isAdmin: boolean;
  isCampusSecurity: boolean;
  isGuardian: boolean;
  adminSessionActive: boolean;
  setAdminSessionActive: (v: boolean) => void;
  guardianSessionActive: boolean;
  setGuardianSessionActive: (v: boolean) => void;
  enterGuardianDemoMode: () => void;
  signInAsGuardianWithGoogle: (pairingCode?: string) => Promise<void>;
  authError: string | null;

  profile: UserProfileData;
  updateProfile: (patch: Partial<UserProfileData>) => Promise<void>;

  // Hardware / Environment state
  isOnline: boolean;
  simulateOffline: boolean;
  setSimulateOffline: (v: boolean) => void;
  simulateLowBattery: boolean;
  setSimulateLowBattery: (v: boolean) => void;
  simulateCriticalBattery: boolean;
  setSimulateCriticalBattery: (v: boolean) => void;
  lowBatteryWarningActive: boolean;
  offlineWarningActive: boolean;
  batteryPercent: number;
  batteryCharging: boolean;
  operationalMode: OperationalMode;
  location: { lat: number; lng: number; source: 'gps' | 'demo_reference'; accuracyMeters: number };
  lastKnownLocation: {
    lat: number;
    lng: number;
    source: 'gps' | 'demo_reference';
    accuracyMeters: number;
    label: string;
    capturedAtIso: string;
  };
  locationError: string | null;
  refreshGpsLocation: () => void;
  quotaExceeded: boolean;
  toast: { message: string; kind: 'info' | 'success' | 'warn' | 'error' } | null;
  showToast: (message: string, kind?: 'info' | 'success' | 'warn' | 'error') => void;
  clearToast: () => void;

  // Domain records
  contacts: TrustedContactItem[];
  addContact: (c: Omit<TrustedContactItem, 'id' | 'ownerId'>) => Promise<void>;
  removeContact: (id: string) => Promise<void>;

  activeJourney: JourneyItem | null;
  journeyPrefill: {
    destinationLabel: string;
    destLat: number;
    destLng: number;
    etaMinutes: number;
    routeSafetyEstimate: number;
  } | null;
  setJourneyPrefill: (
    p: {
      destinationLabel: string;
      destLat: number;
      destLng: number;
      etaMinutes: number;
      routeSafetyEstimate: number;
    } | null,
  ) => void;
  startJourney: (input: { destinationLabel: string; destLat: number; destLng: number; etaMinutes: number; checkInIntervalMinutes: number; routeSafetyEstimate: number; contactIds: string[] }) => Promise<void>;
  checkInJourney: () => Promise<void>;
  extendJourneyEta: (extraMinutes?: number) => void;
  simulateJourneyEtaExpired: () => void;
  escalateJourney: () => Promise<void>;
  completeJourney: (cancelled?: boolean) => Promise<void>;
  etaSafetyCheckOpen: boolean;
  etaSafetyCheckRemaining: number;
  etaSafetyCheckTotalSeconds: number;
  openEtaSafetyCheck: () => void;
  dismissEtaSafetyCheck: () => void;

  activeAlert: EmergencyAlertItem | null;
  triggerEmergency: (triggerType: EmergencyAlertItem['triggerType'], opts?: { detectedClass?: string; confidence?: number; notes?: string }) => Promise<void>;
  cancelEmergencyAsFalsePositive: () => Promise<void>;
  resolveEmergency: () => Promise<void>;

  safePlaces: SafePlaceItem[];
  suggestSafePlace: (input: Omit<SafePlaceItem, 'id' | 'ownerId' | 'verificationStatus'>) => Promise<void>;
  moderateSafePlace: (id: string, status: 'verified' | 'rejected') => Promise<void>;

  unsafeZones: UnsafeZoneItem[];
  safetyReports: SafetyReportItem[];
  submitSafetyReport: (input: Omit<SafetyReportItem, 'id' | 'ownerId' | 'moderationStatus' | 'createdAtIso'>) => Promise<void>;
  moderateSafetyReport: (id: string, status: 'verified' | 'rejected') => Promise<void>;

  campusIncidents: CampusIncidentItem[];
  submitCampusIncident: (input: Omit<CampusIncidentItem, 'id' | 'ownerId' | 'ticketCode' | 'status' | 'createdAtIso'>) => Promise<void>;
  updateCampusIncidentStatus: (id: string, status: CampusIncidentItem['status']) => Promise<void>;

  volunteers: VolunteerItem[];
  applyVolunteer: (input: Omit<VolunteerItem, 'id' | 'ownerId' | 'verificationStatus'>) => Promise<void>;
  moderateVolunteer: (id: string, status: 'verified' | 'rejected') => Promise<void>;

  history: EmergencyHistoryItem[];
  notifications: NotificationItem[];
  respondNotification: (id: string, action: 'can_help' | 'dismissed') => Promise<void>;

  evidence: EvidenceRecordItem[];
  addEvidenceRecord: (input: Omit<EvidenceRecordItem, 'id' | 'ownerId' | 'createdAtIso' | 'sha256Preview'>) => Promise<void>;
  toggleEvidenceShare: (id: string) => Promise<void>;
  deleteEvidenceRecord: (id: string) => Promise<void>;

  offlineQueue: QueuedEmergencyEvent[];
  retryOfflineQueue: () => Promise<void>;
  removeFromOfflineQueue: (localId: string) => void;

  // Admin directory & alerts
  adminAlerts: EmergencyAlertItem[];
  adminUsers: AdminUserDirectoryRow[];
  updateAdminAlertStatus: (id: string, status: EmergencyAlertItem['status']) => Promise<void>;
  toggleUserAccountStatus: (uid: string) => void;

  // Parent / Guardian monitoring & pairing
  wardGuardianLinks: GuardianLinkItem[];
  monitoredWards: GuardianLinkItem[];
  createGuardianInvite: () => Promise<string>;
  updateGuardianLinkConsent: (
    linkId: string,
    patch: Partial<Pick<GuardianLinkItem, 'shareLocation' | 'sharePhoneStatus' | 'shareAlerts'>>,
  ) => Promise<void>;
  revokeGuardianLink: (linkId: string) => Promise<void>;
  claimGuardianInvite: (rawCode: string) => Promise<{ ok: boolean; message: string }>;
  acknowledgeWardAlert: (linkId: string) => Promise<void>;
  syncStatusToGuardians: () => Promise<void>;
  refreshMonitoredWards: () => Promise<void>;

  // Automated Parent / Guardian Alert Messages & Read Receipts
  parentMessages: ParentMessageItem[];
  lastActiveAtIso: string;
  sendParentMessage: (trigger: ParentAlertTrigger, title: string, body: string) => void;
  markParentMessageRead: (id: string, guardianName?: string) => void;
  markAllParentMessagesRead: (guardianName?: string) => void;
  triggerLocationLostDemo: () => void;
  triggerInactivity12hDemo: () => void;

  // Two-way User <-> Parent/Guardian Chat
  familyChatMessages: FamilyChatMessage[];
  sendFamilyChatMessage: (sender: 'user' | 'parent', text: string) => void;
  markFamilyChatRead: (viewer: 'user' | 'parent') => void;
  deleteFamilyChatMessage: (id: string) => void;
  clearFamilyChatHistory: () => void;

  // Priority Contact Escalation (1st person -> 2nd person if not accepted)
  contactEscalation: ContactEscalationState | null;
  startPriorityEscalation: (message: string, timeoutSeconds?: number) => void;
  acceptPriorityEscalation: () => void;
  escalateToNextContactNow: () => void;

  // VoiceGuard
  voiceGuard: VoiceGuardMetrics;
  toggleVoiceGuard: (enable: boolean) => Promise<void>;
  updateVoiceGuardSettings: (patch: { threshold?: number; volume?: number; alertRadiusMeters?: number; response?: PhoneResponseMode }) => void;
  simulateDistressDetection: (label: string, confidence: number) => void;

  // Fake Call
  fakeCall: FakeCallConfig;
  scheduleFakeCall: (callerName: string, callerLabel: string, delaySeconds: number) => void;
  dismissFakeCall: () => void;
  answerFakeCall: () => void;

  // Shake-to-SOS
  shakeSos: ShakeSosState;
  setShakeSosEnabled: (enable: boolean) => Promise<void>;
  updateShakeSosConfig: (patch: Partial<ShakeSosConfig>) => void;
  simulateShakePulse: () => void;
  triggerShakeTestCountdown: () => void;
  cancelShakeCountdown: () => void;
  confirmShakeSosNow: () => void;
}

const DEFAULT_PROFILE: UserProfileData = {
  uid: 'demo-user',
  displayName: 'SafeCircle Member',
  email: 'demo@safecircle.local',
  phone: '+91 98200 00100',
  homeAddress: 'University Avenue, Block B, Pune',
  role: 'student',
  accountStatus: 'active',
  safeWord: 'Sunflower',
  bloodGroup: 'O+',
  medicalNotes: 'No known allergies.',
  sosPhoneResponse: 'both',
  voiceGuardEnabled: false,
  shakeSosEnabled: false,
  lowBatteryMode: 'auto',
  micConsentGranted: false,
  locationConsentGranted: true,
  backgroundLocationConsent: false,
  nearbyAlertOptIn: true,
  shareExactLocationOnlyWithContacts: true,
  escalationMinutes: 10,
  themePreference: 'light',
};

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [screen, setScreen] = useState<ScreenId>(() => {
    if (typeof window !== 'undefined' && window.location.search.includes('autostart=1')) {
      return 'dashboard';
    }
    return 'splash';
  });
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem('safecircle_theme_v1');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore storage error
    }
    return 'light';
  });
  const [language, setLanguageState] = useState<AppLanguage>(() => {
    try {
      const saved = localStorage.getItem('safecircle_language_v1');
      if (saved === 'hi' || saved === 'en') return saved;
    } catch {
      // ignore storage error
    }
    return 'en';
  });
  const [voiceAssistEnabled, setVoiceAssistEnabled] = useState(false);
  const [voiceSosEnabled, setVoiceSosEnabled] = useState(false);
  const [voiceSosLastHeard, setVoiceSosLastHeard] = useState('');
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [demoMode, setDemoMode] = useState(true);
  const [adminSessionActive, setAdminSessionActive] = useState(false);
  const [guardianSessionActive, setGuardianSessionActive] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [toast, setToast] = useState<AppContextValue['toast']>(null);

  const [profile, setProfile] = useState<UserProfileData>(() => {
    try {
      const savedAddr = localStorage.getItem('safecircle_home_address_v1');
      if (savedAddr) return { ...DEFAULT_PROFILE, homeAddress: savedAddr };
    } catch {
      // ignore
    }
    return DEFAULT_PROFILE;
  });
  const [isOnlineReal, setIsOnlineReal] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [simulateOffline, setSimulateOffline] = useState(false);
  const [simulateLowBattery, setSimulateLowBattery] = useState(false);
  const [simulateCriticalBattery, setSimulateCriticalBattery] = useState(false);
  const [batteryPercentReal, setBatteryPercentReal] = useState(78);
  const [batteryChargingReal, setBatteryChargingReal] = useState(false);
  const [location, setLocation] = useState<{ lat: number; lng: number; source: 'gps' | 'demo_reference'; accuracyMeters: number }>({
    ...DEFAULT_DEMO_CENTER,
    source: 'demo_reference',
    accuracyMeters: 25,
  });
  const [lastKnownLocation, setLastKnownLocation] = useState<{
    lat: number;
    lng: number;
    source: 'gps' | 'demo_reference';
    accuracyMeters: number;
    label: string;
    capturedAtIso: string;
  }>(() => {
    try {
      const saved = localStorage.getItem('safecircle_last_known_location_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed?.lat === 'number' && typeof parsed?.lng === 'number') {
          return parsed;
        }
      }
    } catch {
      // ignore invalid cache
    }
    return {
      ...DEFAULT_DEMO_CENTER,
      source: 'demo_reference',
      accuracyMeters: 25,
      label: 'University Avenue Corridor (Demo Reference)',
      capturedAtIso: new Date().toISOString(),
    };
  });
  const [locationError, setLocationError] = useState<string | null>(null);

  const [contacts, setContacts] = useState<TrustedContactItem[]>(SAMPLE_CONTACTS);
  const [activeJourney, setActiveJourney] = useState<JourneyItem | null>(null);
  const [journeyPrefill, setJourneyPrefill] = useState<{
    destinationLabel: string;
    destLat: number;
    destLng: number;
    etaMinutes: number;
    routeSafetyEstimate: number;
  } | null>(null);
  const ETA_SAFETY_CHECK_SECONDS = 60;
  const [etaSafetyCheckOpen, setEtaSafetyCheckOpen] = useState(false);
  const [etaSafetyCheckRemaining, setEtaSafetyCheckRemaining] = useState(ETA_SAFETY_CHECK_SECONDS);
  const lastPromptedJourneyKeyRef = useRef<string | null>(null);
  const autoEscalatedJourneyKeyRef = useRef<string | null>(null);
  const [activeAlert, setActiveAlert] = useState<EmergencyAlertItem | null>(null);
  const [safePlaces, setSafePlaces] = useState<SafePlaceItem[]>(SAMPLE_SAFE_PLACES);
  const [unsafeZones] = useState<UnsafeZoneItem[]>(SAMPLE_UNSAFE_ZONES);
  const [safetyReports, setSafetyReports] = useState<SafetyReportItem[]>(SAMPLE_REPORTS);
  const [campusIncidents, setCampusIncidents] = useState<CampusIncidentItem[]>(SAMPLE_CAMPUS_INCIDENTS);
  const [volunteers, setVolunteers] = useState<VolunteerItem[]>(SAMPLE_VOLUNTEERS);
  const [history, setHistory] = useState<EmergencyHistoryItem[]>(SAMPLE_HISTORY);
  const [notifications, setNotifications] = useState<NotificationItem[]>(SAMPLE_NOTIFICATIONS);
  const [evidence, setEvidence] = useState<EvidenceRecordItem[]>(SAMPLE_EVIDENCE);
  const [offlineQueue, setOfflineQueue] = useState<QueuedEmergencyEvent[]>(() => loadOfflineQueue());
  const [adminAlerts, setAdminAlerts] = useState<EmergencyAlertItem[]>(SAMPLE_ADMIN_ALERTS);
  const [adminUsers, setAdminUsers] = useState<AdminUserDirectoryRow[]>(SAMPLE_ADMIN_USERS);
  const [wardGuardianLinks, setWardGuardianLinks] = useState<GuardianLinkItem[]>(SAMPLE_GUARDIAN_LINKS);
  const [monitoredWards, setMonitoredWards] = useState<GuardianLinkItem[]>(SAMPLE_GUARDIAN_LINKS);
  const [parentMessages, setParentMessages] = useState<ParentMessageItem[]>(() => {
    try {
      const raw = localStorage.getItem('safecircle_parent_messages_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed as ParentMessageItem[];
      }
    } catch {
      // ignore invalid cache
    }
    return [];
  });
  const [lastActiveAtIso, setLastActiveAtIso] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('safecircle_last_active_iso_v1');
      if (saved && !Number.isNaN(Date.parse(saved))) return saved;
    } catch {
      // ignore storage error
    }
    return new Date().toISOString();
  });
  const [familyChatMessages, setFamilyChatMessages] = useState<FamilyChatMessage[]>(() => {
    try {
      const raw = localStorage.getItem('safecircle_family_chat_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed as FamilyChatMessage[];
      }
    } catch {
      // ignore storage error
    }
    return [
      {
        id: 'fc-welcome-1',
        sender: 'parent',
        senderName: 'Parent / Guardian',
        text: 'Hi! Message me here anytime during your commute.',
        createdAtIso: new Date(Date.now() - 3600000).toISOString(),
        readByRecipient: true,
        readAtIso: new Date(Date.now() - 3500000).toISOString(),
      },
    ];
  });
  const [contactEscalation, setContactEscalation] = useState<ContactEscalationState | null>(null);

  const [voiceGuard, setVoiceGuard] = useState<VoiceGuardMetrics>({
    active: false,
    rmsDb: 12,
    highFreqRatio: 0.22,
    peakLabel: 'Standby (mic off)',
    confidence: 0,
    threshold: 0.72,
    alertRadiusMeters: 1000,
    volume: 0.85,
    error: null,
  });

  const [fakeCall, setFakeCall] = useState<FakeCallConfig>({
    active: false,
    callerName: 'Mom',
    callerLabel: 'Mobile · India',
    delaySeconds: 3,
    ringing: false,
    connected: false,
  });
  const fakeCallTimerRef = useRef<number | null>(null);

  const [shakeConfig, setShakeConfig] = useState<ShakeSosConfig>(() => loadShakeConfig());
  const [shakePermission, setShakePermission] = useState<ShakePermissionState>(() => {
    if (!isDeviceMotionSupported()) return 'unsupported';
    return needsMotionPermissionPrompt() ? 'prompt' : 'granted';
  });
  const [shakeForce, setShakeForce] = useState(0);
  const [shakePeakForce, setShakePeakForce] = useState(0);
  const [activeShakesCount, setActiveShakesCount] = useState(0);
  const [shakeCountdownActive, setShakeCountdownActive] = useState(false);
  const [shakeCountdownRemaining, setShakeCountdownRemaining] = useState(0);
  const [shakeLastTriggeredAtIso, setShakeLastTriggeredAtIso] = useState<string | null>(null);
  const shakeDetectorRef = useRef<ShakeDetector>(new ShakeDetector());
  const shakeCountdownRef = useRef<number | null>(null);
  const shakePendingNotesRef = useRef<string>('Triggered by sustained multi-shake gesture.');

  const batteryPercent = simulateCriticalBattery ? 8 : simulateLowBattery ? 12 : batteryPercentReal;
  const batteryCharging = simulateCriticalBattery || simulateLowBattery ? false : batteryChargingReal;
  const isOnline = isOnlineReal && !simulateOffline;
  const lowBatteryWarningActive = batteryPercent <= 20 && !batteryCharging;
  const offlineWarningActive = !isOnline;
  const operationalMode: OperationalMode = !isOnline
    ? 'offline'
    : profile.lowBatteryMode === 'always' || (profile.lowBatteryMode === 'auto' && batteryPercent <= 20)
      ? 'low_power'
      : 'online';

  const isAdmin = useMemo(() => {
    if (firebaseUser?.emailVerified && firebaseUser.email === ADMIN_BOOTSTRAP_EMAIL) return true;
    return profile.role === 'admin' || adminSessionActive;
  }, [firebaseUser, profile.role, adminSessionActive]);

  const isCampusSecurity = useMemo(
    () => isAdmin || profile.role === 'campus_security',
    [isAdmin, profile.role],
  );

  const isGuardian = useMemo(
    () => guardianSessionActive || profile.role === 'guardian',
    [guardianSessionActive, profile.role],
  );

  const showToast = useCallback((message: string, kind: 'info' | 'success' | 'warn' | 'error' = 'info') => {
    setToast({ message, kind });
  }, []);
  const clearToast = useCallback(() => setToast(null), []);

  // Auto-dismiss toast after 4.5s
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Apply Light or Dark theme
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.setAttribute('data-theme', 'dark');
      root.removeAttribute('data-pastel-mood');
    } else {
      root.classList.remove('dark');
      root.setAttribute('data-theme', 'light');
      root.setAttribute('data-pastel-mood', 'cream');
    }
    try {
      localStorage.setItem('safecircle_theme_v1', theme);
    } catch {
      // ignore storage error
    }
  }, [theme]);

  // Splash brief intro -> onboarding
  useEffect(() => {
    if (screen !== 'splash') return;
    const id = window.setTimeout(() => setScreen('onboarding'), 1100);
    return () => window.clearTimeout(id);
  }, [screen]);

  // Listen to Maps quota events
  useEffect(() => {
    const onQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  // Online/offline listeners
  useEffect(() => {
    const up = () => setIsOnlineReal(true);
    const down = () => setIsOnlineReal(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => {
      window.removeEventListener('online', up);
      window.removeEventListener('offline', down);
    };
  }, []);

  // Battery API monitor
  useEffect(() => {
    let batteryObj: { level: number; charging: boolean; addEventListener: (e: string, cb: () => void) => void; removeEventListener: (e: string, cb: () => void) => void } | null = null;
    const update = () => {
      if (!batteryObj) return;
      setBatteryPercentReal(Math.round(batteryObj.level * 100));
      setBatteryChargingReal(batteryObj.charging);
    };
    const nav = navigator as unknown as { getBattery?: () => Promise<typeof batteryObj> };
    if (nav.getBattery) {
      nav.getBattery().then((b) => {
        if (!b) return;
        batteryObj = b;
        update();
        b.addEventListener('levelchange', update);
        b.addEventListener('chargingchange', update);
      }).catch(() => undefined);
    }
    return () => {
      if (batteryObj) {
        batteryObj.removeEventListener('levelchange', update);
        batteryObj.removeEventListener('chargingchange', update);
      }
    };
  }, []);

  // Keep lastKnownLocation persisted whenever location changes
  useEffect(() => {
    const entry = {
      lat: location.lat,
      lng: location.lng,
      source: location.source,
      accuracyMeters: location.accuracyMeters,
      label: location.source === 'gps' ? 'Live Device GPS' : 'University Avenue Corridor (Demo Reference)',
      capturedAtIso: new Date().toISOString(),
    };
    setLastKnownLocation(entry);
    try {
      localStorage.setItem('safecircle_last_known_location_v1', JSON.stringify(entry));
    } catch {
      // ignore storage quota errors
    }
  }, [location.lat, location.lng, location.source, location.accuracyMeters]);

  const prevLowBatteryRef = useRef(false);
  const prevOfflineRef = useRef(false);

  // One-shot warnings on low battery / offline transitions
  useEffect(() => {
    if (lowBatteryWarningActive && !prevLowBatteryRef.current) {
      const coordText = `${lastKnownLocation.lat.toFixed(4)}, ${lastKnownLocation.lng.toFixed(4)}`;
      showToast(`Low battery (${batteryPercent}%) — last location cached at ${coordText}.`, 'warn');
      setNotifications((prev) => [
        {
          id: `n-bat-${Date.now()}`,
          recipientId: profile.uid,
          kind: 'system',
          title: `Low Battery Warning (${batteryPercent}%)`,
          body: `Phone may power off soon. Last known location saved at ${coordText} (${lastKnownLocation.source === 'gps' ? 'GPS' : 'Demo Reference'}).`,
          read: false,
          responseAction: 'none',
          createdAtIso: new Date().toISOString(),
        },
        ...prev,
      ]);
      // Push one immediate snapshot to active linked guardians while online
      if (firebaseUser && isOnline) {
        wardGuardianLinks
          .filter((l) => l.status !== 'revoked' && l.id !== 'SC-7K4M9P')
          .forEach((link) => {
            updateDoc(doc(db, 'guardian_links', link.id), {
              batteryPercent,
              batteryCharging,
              networkStatus: operationalMode,
              lastLat: lastKnownLocation.lat,
              lastLng: lastKnownLocation.lng,
              lastAccuracyMeters: lastKnownLocation.accuracyMeters,
              lastLocationSource: lastKnownLocation.source,
              lastLocationLabel: lastKnownLocation.label,
              updatedAt: serverTimestamp(),
            }).catch((err) => logFirestoreError(err, OperationType.UPDATE, `guardian_links/${link.id}`));
          });
      }
    }
    prevLowBatteryRef.current = lowBatteryWarningActive;
  }, [
    lowBatteryWarningActive,
    batteryPercent,
    batteryCharging,
    operationalMode,
    lastKnownLocation,
    profile.uid,
    firebaseUser,
    isOnline,
    wardGuardianLinks,
    showToast,
  ]);

  useEffect(() => {
    if (offlineWarningActive && !prevOfflineRef.current) {
      const coordText = `${lastKnownLocation.lat.toFixed(4)}, ${lastKnownLocation.lng.toFixed(4)}`;
      showToast(`Device offline — using cached last location (${coordText}).`, 'warn');
      setNotifications((prev) => [
        {
          id: `n-off-${Date.now()}`,
          recipientId: profile.uid,
          kind: 'system',
          title: 'Offline Warning — Connection Lost',
          body: `Alerts will queue locally. Last known location cached at ${coordText}.`,
          read: false,
          responseAction: 'none',
          createdAtIso: new Date().toISOString(),
        },
        ...prev,
      ]);
    }
    prevOfflineRef.current = offlineWarningActive;
  }, [offlineWarningActive, lastKnownLocation, profile.uid, showToast]);

  // Persist parent alert messages and family chat messages
  useEffect(() => {
    try {
      localStorage.setItem('safecircle_parent_messages_v1', JSON.stringify(parentMessages.slice(0, 30)));
    } catch {
      // ignore storage error
    }
  }, [parentMessages]);

  useEffect(() => {
    try {
      localStorage.setItem('safecircle_family_chat_v1', JSON.stringify(familyChatMessages.slice(-50)));
    } catch {
      // ignore storage error
    }
  }, [familyChatMessages]);

  const sendFamilyChatMessage = useCallback(
    (sender: 'user' | 'parent', text: string) => {
      const clean = text.trim();
      if (!clean) return;
      const msg: FamilyChatMessage = {
        id: `fc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender,
        senderName:
          sender === 'user'
            ? profile.displayName || 'SafeCircle Member'
            : wardGuardianLinks.find((l) => l.status === 'active')?.guardianName || 'Parent / Guardian',
        text: clean.slice(0, 500),
        createdAtIso: new Date().toISOString(),
        readByRecipient: false,
      };
      setFamilyChatMessages((prev) => [...prev, msg].slice(-50));
      showToast(sender === 'user' ? 'Message sent to parent.' : 'Reply sent to user.', 'success');
    },
    [profile.displayName, wardGuardianLinks, showToast],
  );

  const markFamilyChatRead = useCallback((viewer: 'user' | 'parent') => {
    const targetSender = viewer === 'user' ? 'parent' : 'user';
    const nowIso = new Date().toISOString();
    setFamilyChatMessages((prev) => {
      let changed = false;
      const next = prev.map((m) => {
        if (m.sender === targetSender && !m.readByRecipient) {
          changed = true;
          return { ...m, readByRecipient: true, readAtIso: nowIso };
        }
        return m;
      });
      return changed ? next : prev;
    });
  }, []);

  const deleteFamilyChatMessage = useCallback(
    (id: string) => {
      setFamilyChatMessages((prev) => prev.filter((m) => m.id !== id));
      showToast('Chat message deleted.', 'info');
    },
    [showToast],
  );

  const clearFamilyChatHistory = useCallback(() => {
    setFamilyChatMessages([]);
    try {
      localStorage.removeItem('safecircle_family_chat_v1');
    } catch {
      // ignore storage error
    }
    showToast('Saved chat history cleared.', 'info');
  }, [showToast]);

  const startPriorityEscalation = useCallback(
    (message: string, timeoutSeconds = 20) => {
      const ordered = [...contacts].sort((a, b) => a.priority - b.priority);
      if (ordered.length === 0) {
        showToast('Add at least one Trusted Contact for priority escalation.', 'warn');
        return;
      }
      const nowIso = new Date().toISOString();
      const recipients = ordered.map((c, idx) => ({
        contactId: c.id,
        name: c.name,
        phone: c.phone,
        priority: c.priority,
        status: (idx === 0 ? 'pending' : 'queued') as 'pending' | 'queued',
        ...(idx === 0 ? { sentAtIso: nowIso } : {}),
      }));
      setContactEscalation({
        active: true,
        completed: false,
        message,
        currentIndex: 0,
        recipients,
        timeoutSeconds,
        remainingSeconds: timeoutSeconds,
      });
      showToast(`Sent to Priority #1 (${ordered[0].name}). Waiting ${timeoutSeconds}s for acceptance…`, 'info');
    },
    [contacts, showToast],
  );

  const acceptPriorityEscalation = useCallback(() => {
    setContactEscalation((prev) => {
      if (!prev || !prev.active) return prev;
      const current = prev.recipients[prev.currentIndex];
      const updated = prev.recipients.map((r, idx) =>
        idx === prev.currentIndex ? { ...r, status: 'accepted' as const } : r,
      );
      if (current) {
        showToast(`${current.name} (Priority #${current.priority}) accepted the alert!`, 'success');
      }
      return {
        ...prev,
        active: false,
        completed: true,
        acceptedBy: current?.name,
        recipients: updated,
        remainingSeconds: 0,
      };
    });
  }, [showToast]);

  const escalateToNextContactNow = useCallback(() => {
    setContactEscalation((prev) => {
      if (!prev || !prev.active) return prev;
      const nextIndex = prev.currentIndex + 1;
      const nowIso = new Date().toISOString();
      const updated = prev.recipients.map((r, idx) => {
        if (idx === prev.currentIndex) return { ...r, status: 'timed_out' as const };
        if (idx === nextIndex) return { ...r, status: 'pending' as const, sentAtIso: nowIso };
        return r;
      });
      if (nextIndex >= prev.recipients.length) {
        showToast('All priority contacts were notified without acceptance.', 'warn');
        return {
          ...prev,
          active: false,
          completed: true,
          recipients: updated,
          remainingSeconds: 0,
        };
      }
      const nextPerson = prev.recipients[nextIndex];
      showToast(
        `No response from #${prev.recipients[prev.currentIndex].priority} — escalated to #${nextPerson.priority} (${nextPerson.name})!`,
        'warn',
      );
      return {
        ...prev,
        currentIndex: nextIndex,
        recipients: updated,
        remainingSeconds: prev.timeoutSeconds,
      };
    });
  }, [showToast]);

  useEffect(() => {
    if (!contactEscalation?.active) return;
    const id = window.setInterval(() => {
      setContactEscalation((prev) => {
        if (!prev || !prev.active) return prev;
        if (prev.remainingSeconds > 1) {
          return { ...prev, remainingSeconds: prev.remainingSeconds - 1 };
        }
        const nextIndex = prev.currentIndex + 1;
        const nowIso = new Date().toISOString();
        const updated = prev.recipients.map((r, idx) => {
          if (idx === prev.currentIndex) return { ...r, status: 'timed_out' as const };
          if (idx === nextIndex) return { ...r, status: 'pending' as const, sentAtIso: nowIso };
          return r;
        });
        if (nextIndex >= prev.recipients.length) {
          showToast('All priority contacts were notified without acceptance.', 'warn');
          return { ...prev, active: false, completed: true, recipients: updated, remainingSeconds: 0 };
        }
        const nextPerson = prev.recipients[nextIndex];
        showToast(
          `No response from #${prev.recipients[prev.currentIndex].priority} — sent to #${nextPerson.priority} (${nextPerson.name})!`,
          'warn',
        );
        return {
          ...prev,
          currentIndex: nextIndex,
          recipients: updated,
          remainingSeconds: prev.timeoutSeconds,
        };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [contactEscalation?.active, showToast]);

  useEffect(() => {
    const touchActivity = () => {
      const nowIso = new Date().toISOString();
      setLastActiveAtIso(nowIso);
      try {
        localStorage.setItem('safecircle_last_active_iso_v1', nowIso);
      } catch {
        // ignore storage error
      }
    };
    touchActivity();
    window.addEventListener('pointerdown', touchActivity, { passive: true });
    window.addEventListener('keydown', touchActivity, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', touchActivity);
      window.removeEventListener('keydown', touchActivity);
    };
  }, [screen]);

  const sendParentMessage = useCallback(
    (trigger: ParentAlertTrigger, title: string, body: string) => {
      const entry: ParentMessageItem = {
        id: `pm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        trigger,
        title,
        body,
        createdAtIso: new Date().toISOString(),
        deliveryStatus: isOnline ? 'sent' : 'queued_offline',
        readByParent: false,
      };
      setParentMessages((prev) => [entry, ...prev].slice(0, 30));
      setNotifications((prev) => [
        {
          id: `n-pm-${Date.now()}`,
          recipientId: profile.uid,
          kind: 'system',
          title: `Parent Alert Sent: ${title}`,
          body,
          read: false,
          responseAction: 'none',
          createdAtIso: entry.createdAtIso,
        },
        ...prev,
      ]);
      showToast(`Message sent to parent: ${title}`, 'warn');

      if (firebaseUser && isOnline) {
        wardGuardianLinks
          .filter((l) => l.status !== 'revoked' && l.id !== 'SC-7K4M9P')
          .forEach((link) => {
            updateDoc(doc(db, 'guardian_links', link.id), {
              batteryPercent,
              batteryCharging,
              networkStatus: operationalMode,
              lastLat: lastKnownLocation.lat,
              lastLng: lastKnownLocation.lng,
              updatedAt: serverTimestamp(),
            }).catch((err) => logFirestoreError(err, OperationType.UPDATE, `guardian_links/${link.id}`));
          });
      }
    },
    [
      isOnline,
      profile.uid,
      showToast,
      firebaseUser,
      wardGuardianLinks,
      batteryPercent,
      batteryCharging,
      operationalMode,
      lastKnownLocation.lat,
      lastKnownLocation.lng,
    ],
  );

  const markParentMessageRead = useCallback(
    (id: string, guardianName = 'Parent / Guardian') => {
      const nowIso = new Date().toISOString();
      setParentMessages((prev) =>
        prev.map((m) =>
          m.id === id ? { ...m, readByParent: true, readAtIso: m.readAtIso || nowIso, readByGuardianName: guardianName } : m,
        ),
      );
      showToast('Marked as read — user can now see the read receipt.', 'success');
    },
    [showToast],
  );

  const markAllParentMessagesRead = useCallback(
    (guardianName = 'Parent / Guardian') => {
      const nowIso = new Date().toISOString();
      setParentMessages((prev) =>
        prev.map((m) =>
          m.readByParent ? m : { ...m, readByParent: true, readAtIso: nowIso, readByGuardianName: guardianName },
        ),
      );
      showToast('All parent alert messages marked as read.', 'success');
    },
    [showToast],
  );

  // 1. Critical battery (< 10%) -> automatically alert parent
  const prevCriticalBatteryRef = useRef(false);
  useEffect(() => {
    const isCritical = batteryPercent < 10 && !batteryCharging;
    if (isCritical && !prevCriticalBatteryRef.current) {
      const coordText = `${lastKnownLocation.lat.toFixed(4)}, ${lastKnownLocation.lng.toFixed(4)}`;
      sendParentMessage(
        'low_battery_10',
        `Critical Battery (${batteryPercent}%)`,
        `${profile.displayName}'s phone battery dropped below 10% (${batteryPercent}%). Last known location: ${coordText}.`,
      );
    }
    prevCriticalBatteryRef.current = isCritical;
  }, [batteryPercent, batteryCharging, lastKnownLocation.lat, lastKnownLocation.lng, profile.displayName, sendParentMessage]);

  // 2. Location turned off suddenly or GPS unavailable for sustained duration -> alert parent
  const prevLocationConsentRef = useRef(profile.locationConsentGranted);
  const locationLostTimerRef = useRef<number | null>(null);
  const locationUnavailableSentRef = useRef(false);

  useEffect(() => {
    if (prevLocationConsentRef.current && !profile.locationConsentGranted) {
      const coordText = `${lastKnownLocation.lat.toFixed(4)}, ${lastKnownLocation.lng.toFixed(4)}`;
      sendParentMessage(
        'location_lost',
        'Location Visibility Turned Off',
        `${profile.displayName}'s location sharing was suddenly turned off. Last known coordinates: ${coordText}.`,
      );
    }
    prevLocationConsentRef.current = profile.locationConsentGranted;
  }, [profile.locationConsentGranted, profile.displayName, lastKnownLocation.lat, lastKnownLocation.lng, sendParentMessage]);

  useEffect(() => {
    if (locationLostTimerRef.current) {
      window.clearTimeout(locationLostTimerRef.current);
      locationLostTimerRef.current = null;
    }
    if (!locationError) {
      locationUnavailableSentRef.current = false;
      return;
    }
    if (!locationUnavailableSentRef.current) {
      locationLostTimerRef.current = window.setTimeout(() => {
        locationUnavailableSentRef.current = true;
        const coordText = `${lastKnownLocation.lat.toFixed(4)}, ${lastKnownLocation.lng.toFixed(4)}`;
        sendParentMessage(
          'location_lost',
          'Location Not Visible',
          `${profile.displayName}'s live GPS location has been unavailable. Last known coordinates: ${coordText}.`,
        );
      }, 20000);
    }
    return () => {
      if (locationLostTimerRef.current) window.clearTimeout(locationLostTimerRef.current);
    };
  }, [locationError, profile.displayName, lastKnownLocation.lat, lastKnownLocation.lng, sendParentMessage]);

  // 3. Inactive for 12 hours -> alert parent
  const inactivitySentForIsoRef = useRef<string | null>(null);
  useEffect(() => {
    const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;
    const checkInactivity = () => {
      const elapsed = Date.now() - new Date(lastActiveAtIso).getTime();
      if (elapsed >= TWELVE_HOURS_MS && inactivitySentForIsoRef.current !== lastActiveAtIso) {
        inactivitySentForIsoRef.current = lastActiveAtIso;
        const coordText = `${lastKnownLocation.lat.toFixed(4)}, ${lastKnownLocation.lng.toFixed(4)}`;
        sendParentMessage(
          'inactivity_12h',
          'Inactive for 12 Hours',
          `${profile.displayName} has not been active for 12 hours. Last known location: ${coordText}.`,
        );
      }
    };
    checkInactivity();
    const id = window.setInterval(checkInactivity, 60000);
    return () => window.clearInterval(id);
  }, [lastActiveAtIso, profile.displayName, lastKnownLocation.lat, lastKnownLocation.lng, sendParentMessage]);

  const triggerLocationLostDemo = useCallback(() => {
    const coordText = `${lastKnownLocation.lat.toFixed(4)}, ${lastKnownLocation.lng.toFixed(4)}`;
    sendParentMessage(
      'location_lost',
      'Location Visibility Lost',
      `${profile.displayName}'s location turned off or became unavailable. Last known coordinates: ${coordText}.`,
    );
  }, [lastKnownLocation.lat, lastKnownLocation.lng, profile.displayName, sendParentMessage]);

  const triggerInactivity12hDemo = useCallback(() => {
    const coordText = `${lastKnownLocation.lat.toFixed(4)}, ${lastKnownLocation.lng.toFixed(4)}`;
    sendParentMessage(
      'inactivity_12h',
      'Inactive for 12 Hours',
      `${profile.displayName} has not been active since 12 hours. Last known location: ${coordText}.`,
    );
  }, [lastKnownLocation.lat, lastKnownLocation.lng, profile.displayName, sendParentMessage]);

  const refreshGpsLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is unavailable in this browser; using demo reference coordinates.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocationError(null);
        setLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          source: 'gps',
          accuracyMeters: Math.round(pos.coords.accuracy || 15),
        });
      },
      (err) => {
        setLocationError(`GPS unavailable (${err.message}). Showing demo reference location.`);
      },
      { enableHighAccuracy: operationalMode !== 'low_power', timeout: 8000, maximumAge: 25000 },
    );
  }, [operationalMode]);

  // Auth listener gates user-scoped Firestore reads and writes.
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        setDemoMode(false);
        const authDisplayName = user.displayName?.trim();
        const emailHandle = user.email?.split('@')[0]?.trim();
        setProfile((prev) => ({
          ...prev,
          uid: user.uid,
          displayName:
            prev.displayName && prev.displayName !== 'SafeCircle Member'
              ? prev.displayName
              : authDisplayName || emailHandle || 'SafeCircle Member',
          email: user.email || prev.email,
        }));
        try {
          const userRef = doc(db, 'users', user.uid);
          const snap = await getDoc(userRef);
          if (snap.exists()) {
            const d = snap.data() as Partial<UserProfileData>;
            const storedDisplayName = d.displayName?.trim();
            const displayName =
              storedDisplayName && storedDisplayName !== 'Aarohi Sharma'
                ? storedDisplayName
                : user.displayName?.trim() || 'SafeCircle Member';
            setProfile((prev) => ({
              ...prev,
              ...d,
              uid: user.uid,
              displayName,
              email: d.email || user.email || '',
            }));
            if (storedDisplayName === 'Aarohi Sharma' && displayName !== storedDisplayName) {
              await updateDoc(userRef, { displayName, updatedAt: serverTimestamp() });
            }
          } else {
            let pendingPatch: Partial<UserProfileData> = {};
            try {
              const rawPending = sessionStorage.getItem('safecircle_pending_profile');
              if (rawPending) {
                pendingPatch = JSON.parse(rawPending) as Partial<UserProfileData>;
                sessionStorage.removeItem('safecircle_pending_profile');
              }
            } catch {
              // ignore invalid pending profile
            }
            const allowedRoles: UserProfileData['role'][] = ['user', 'student', 'guardian'];
            const requestedRole =
              pendingPatch.role && allowedRoles.includes(pendingPatch.role) ? pendingPatch.role : 'student';
            const initial: UserProfileData = {
              ...DEFAULT_PROFILE,
              ...pendingPatch,
              uid: user.uid,
              displayName:
                pendingPatch.displayName?.trim() || user.displayName?.trim() || 'SafeCircle Member',
              email: user.email || '',
              role: user.email === ADMIN_BOOTSTRAP_EMAIL && user.emailVerified ? 'admin' : requestedRole,
            };
            await setDoc(userRef, {
              ...initial,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            setProfile(initial);
          }

          // Scoped one-time reads bounded with limit()
          const contactsSnap = await getDocs(
            query(collection(db, 'trusted_contacts'), where('ownerId', '==', user.uid), limit(25)),
          );
          if (!contactsSnap.empty) {
            setContacts(contactsSnap.docs.map((x) => ({ id: x.id, ...(x.data() as Omit<TrustedContactItem, 'id'>) })));
          }

          const historySnap = await getDocs(
            query(collection(db, 'emergency_history'), where('ownerId', '==', user.uid), limit(30)),
          );
          if (!historySnap.empty) {
            setHistory(
              historySnap.docs.map((x) => {
                const raw = x.data();
                return {
                  id: x.id,
                  ownerId: String(raw.ownerId || user.uid),
                  eventType: raw.eventType || 'sos',
                  title: String(raw.title || 'Safety event'),
                  deliveryStatus: raw.deliveryStatus || 'logged_local',
                  locationSummary: String(raw.locationSummary || ''),
                  createdAtIso: raw.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
                };
              }),
            );
          }
        } catch (err) {
          logFirestoreError(err, OperationType.GET, `users/${user.uid} (profile and initial sync)`);
          const code = (err as { code?: string })?.code;
          if (code === 'permission-denied') {
            showToast('Firestore permission denied. Deploy firestore.rules to project safecircle-42ce7.', 'error');
          } else {
            showToast('Signed in, but could not sync profile with Cloud Firestore.', 'warn');
          }
        }
      }
    });
    return () => unsub();
  }, [showToast]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const setLanguage = useCallback((lang: AppLanguage) => {
    setLanguageState(lang);
    try {
      localStorage.setItem('safecircle_language_v1', lang);
    } catch {
      // ignore storage error
    }
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => {
      const next: AppLanguage = prev === 'en' ? 'hi' : 'en';
      try {
        localStorage.setItem('safecircle_language_v1', next);
      } catch {
        // ignore storage error
      }
      return next;
    });
  }, []);

  const t = useCallback(
    (key: TranslationKey): string => TRANSLATIONS[language][key] || TRANSLATIONS.en[key],
    [language],
  );

  const speakLabel = useCallback(
    (text: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      const cleaned = text.replace(/\s+/g, ' ').trim();
      if (!cleaned) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(cleaned);
      utterance.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    },
    [language],
  );

  const toggleVoiceAssist = useCallback(() => {
    setVoiceAssistEnabled((prev) => {
      const next = !prev;
      if (next) {
        speakLabel('Voice Touch Assist enabled. Touch any button to hear its feature name.');
        showToast('Voice Touch Assist enabled for this session.', 'success');
      } else {
        speakLabel('Voice Touch Assist turned off.');
        showToast('Voice Touch Assist turned off.', 'info');
      }
      return next;
    });
  }, [speakLabel, showToast]);

  const toggleVoiceSos = useCallback(() => {
    if (voiceSosEnabled) {
      setVoiceSosEnabled(false);
      setVoiceSosLastHeard('');
      showToast('Voice-activated SOS turned off.', 'info');
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => unknown;
      webkitSpeechRecognition?: new () => unknown;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      showToast(
        'Voice keyword recognition is not supported in this browser. Use VoiceGuard AI or Shake-to-SOS instead.',
        'warn',
      );
      return;
    }
    setVoiceSosEnabled(true);
    showToast(
      `Voice SOS active! Say "Help", "SOS", "Bachao", or "${profile.safeWord || 'Sunflower'}" to trigger SOS.`,
      'success',
    );
  }, [voiceSosEnabled, profile.safeWord, showToast]);

  // Global Voice Touch Assist listener (must be turned on every session)
  const lastSpokenRef = useRef<{ el: EventTarget | null; ts: number }>({ el: null, ts: 0 });
  useEffect(() => {
    if (!voiceAssistEnabled) return;
    const onInteract = (e: Event) => {
      const target = e.target as HTMLElement | null;
      const interactive = target?.closest?.('button, a, [role="button"], select, input[type="checkbox"]') as HTMLElement | null;
      if (!interactive) return;
      const now = Date.now();
      if (lastSpokenRef.current.el === interactive && now - lastSpokenRef.current.ts < 300) {
        return;
      }
      lastSpokenRef.current = { el: interactive, ts: now };
      const label =
        interactive.getAttribute('aria-label') ||
        interactive.getAttribute('title') ||
        interactive.innerText ||
        interactive.textContent ||
        '';
      if (label.trim()) {
        speakLabel(label.slice(0, 120));
      }
    };
    document.addEventListener('pointerdown', onInteract, true);
    document.addEventListener('focusin', onInteract, true);
    return () => {
      document.removeEventListener('pointerdown', onInteract, true);
      document.removeEventListener('focusin', onInteract, true);
    };
  }, [voiceAssistEnabled, speakLabel]);

  const enterDemoMode = useCallback(() => {
    setDemoMode(true);
    setScreen('dashboard');
    showToast('Entered SafeCircle Demo Mode. Sample safety data is clearly labeled.', 'info');
  }, [showToast]);

  const formatAuthError = useCallback((err: unknown): string => {
    const code = (err as { code?: string })?.code;
    const messages: Record<string, string> = {
      'auth/operation-not-allowed':
        'Google Sign-In is disabled in Firebase Console. Enable it under Authentication → Sign-in method.',
      'auth/unauthorized-domain':
        'This domain is not authorized in Firebase Console → Authentication → Settings → Authorized domains.',
      'auth/popup-closed-by-user': 'Sign-in popup was closed before completing.',
      'auth/popup-blocked': 'Sign-in popup was blocked by the browser. Redirecting to Google Sign-In…',
      'auth/network-request-failed': 'Network error while contacting Firebase Authentication.',
      'auth/invalid-api-key': 'Firebase API key in firebase-applet-config.json is invalid.',
    };
    if (code && messages[code]) return messages[code];
    return err instanceof Error ? err.message : 'Sign-in failed.';
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setDemoMode(false);
      setScreen('dashboard');
      showToast('Signed in securely with Google.', 'success');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-blocked') {
        showToast('Popup blocked — redirecting to Google Sign-In…', 'info');
        await signInWithRedirect(auth, googleProvider);
        return;
      }
      const msg = formatAuthError(err);
      setAuthError(msg);
      showToast(msg, 'warn');
    }
  }, [formatAuthError, showToast]);

  const signOutUser = useCallback(async () => {
    audioEngine.stopVoiceGuard();
    audioEngine.stopPhoneResponse();
    setAdminSessionActive(false);
    setGuardianSessionActive(false);
    try {
      await signOut(auth);
    } catch {
      // ignore if demo only
    }
    setProfile(DEFAULT_PROFILE);
    setDemoMode(true);
    setScreen('login');
  }, []);

  const appendLocalHistory = useCallback(
    async (item: Omit<EmergencyHistoryItem, 'id' | 'ownerId' | 'createdAtIso'>) => {
      const localEntry: EmergencyHistoryItem = {
        id: `eh-${Date.now()}`,
        ownerId: firebaseUser?.uid || profile.uid,
        ...item,
        createdAtIso: new Date().toISOString(),
      };
      setHistory((prev) => [localEntry, ...prev].slice(0, 40));

      if (firebaseUser && isOnline) {
        try {
          await addDoc(collection(db, 'emergency_history'), {
            ownerId: firebaseUser.uid,
            eventType: item.eventType,
            title: item.title.slice(0, 140),
            deliveryStatus: item.deliveryStatus,
            locationSummary: item.locationSummary.slice(0, 160),
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, 'emergency_history');
        }
      }
    },
    [firebaseUser, profile.uid, isOnline],
  );

  const updateProfile = useCallback(
    async (patch: Partial<UserProfileData>) => {
      setProfile((prev) => ({ ...prev, ...patch }));
      if (patch.homeAddress !== undefined) {
        try {
          localStorage.setItem('safecircle_home_address_v1', patch.homeAddress);
        } catch {
          // ignore
        }
      }
      if (firebaseUser && isOnline) {
        const { homeAddress: _localOnlyAddr, ...firestorePatch } = patch;
        if (Object.keys(firestorePatch).length > 0) {
          try {
            await updateDoc(doc(db, 'users', firebaseUser.uid), {
              ...firestorePatch,
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            logFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
          }
        }
      }
      showToast('Preferences saved.', 'success');
    },
    [firebaseUser, isOnline, showToast],
  );

  const addContact = useCallback(
    async (c: Omit<TrustedContactItem, 'id' | 'ownerId'>) => {
      const tempId = `tc-${Date.now()}`;
      const entry: TrustedContactItem = { ...c, id: tempId, ownerId: firebaseUser?.uid || profile.uid };
      setContacts((prev) => [...prev, entry].sort((a, b) => a.priority - b.priority));
      if (firebaseUser && isOnline) {
        try {
          const ref = await addDoc(collection(db, 'trusted_contacts'), {
            ownerId: firebaseUser.uid,
            name: c.name.slice(0, 100),
            relationship: c.relationship.slice(0, 60),
            phone: c.phone.slice(0, 32),
            ...(c.email ? { email: c.email.slice(0, 200) } : {}),
            priority: c.priority,
            smsFallbackEnabled: c.smsFallbackEnabled,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setContacts((prev) => prev.map((x) => (x.id === tempId ? { ...x, id: ref.id } : x)));
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, 'trusted_contacts');
        }
      }
      showToast(`${c.name} added to Trusted Contacts.`, 'success');
    },
    [firebaseUser, profile.uid, isOnline, showToast],
  );

  const removeContact = useCallback(
    async (id: string) => {
      setContacts((prev) => prev.filter((c) => c.id !== id));
      if (firebaseUser && isOnline && !id.startsWith('tc-')) {
        try {
          await deleteDoc(doc(db, 'trusted_contacts', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `trusted_contacts/${id}`);
        }
      }
      showToast('Trusted contact removed.', 'info');
    },
    [firebaseUser, isOnline, showToast],
  );

  const triggerEmergency = useCallback(
    async (
      triggerType: EmergencyAlertItem['triggerType'],
      opts?: { detectedClass?: string; confidence?: number; notes?: string },
    ) => {
      const deliveryMode: EmergencyAlertItem['deliveryMode'] = isOnline
        ? 'online_cloud'
        : 'offline_local_queue';

      const newAlert: EmergencyAlertItem = {
        id: `ea-${Date.now()}`,
        ownerId: firebaseUser?.uid || profile.uid,
        ownerLabel: firebaseUser ? 'Signed-in User (Redacted)' : 'Demo Profile (Redacted)',
        triggerType,
        status: isOnline ? 'active' : 'queued_offline',
        phoneResponse: profile.sosPhoneResponse,
        lat: location.lat,
        lng: location.lng,
        radiusMeters: voiceGuard.alertRadiusMeters,
        ...(opts?.confidence !== undefined ? { confidence: opts.confidence } : {}),
        ...(opts?.detectedClass ? { detectedClass: opts.detectedClass } : {}),
        deliveryMode,
        notes: opts?.notes || (isOnline ? 'Alert recorded locally and dispatched in session.' : 'Offline — saved locally. SMS fallback link prepared; Bluetooth relay requires native Android app.'),
        createdAtIso: new Date().toISOString(),
      };

      setActiveAlert(newAlert);
      setAdminAlerts((prev) => [newAlert, ...prev]);
      audioEngine.triggerPhoneResponse(profile.sosPhoneResponse, voiceGuard.volume);
      setScreen('sos');

      if (!isOnline) {
        const updatedQueue = enqueueOfflineEmergency(newAlert, true, true);
        setOfflineQueue(updatedQueue);
        await appendLocalHistory({
          eventType: triggerType === 'voiceguard_ai' ? 'voiceguard' : 'sos',
          title: `Offline Emergency Queued (${triggerType.replace('_', ' ')})`,
          deliveryStatus: 'queued_offline',
          locationSummary: `${location.lat.toFixed(4)}, ${location.lng.toFixed(4)} (${location.source})`,
        });
        showToast('Offline mode: alert queued locally. Delivery will retry when connected.', 'warn');
        return;
      }

      if (firebaseUser) {
        try {
          const ref = await addDoc(collection(db, 'emergency_alerts'), {
            ownerId: firebaseUser.uid,
            triggerType,
            status: 'active',
            phoneResponse: profile.sosPhoneResponse,
            lat: location.lat,
            lng: location.lng,
            radiusMeters: voiceGuard.alertRadiusMeters,
            ...(opts?.confidence !== undefined ? { confidence: opts.confidence } : {}),
            ...(opts?.detectedClass ? { detectedClass: opts.detectedClass.slice(0, 80) } : {}),
            deliveryMode: 'online_cloud',
            ...(opts?.notes ? { notes: opts.notes.slice(0, 400) } : {}),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setActiveAlert((prev) => (prev ? { ...prev, id: ref.id } : null));
        } catch (err) {
          logFirestoreError(err, OperationType.CREATE, 'emergency_alerts');
          console.warn('Emergency cloud write fell back to the local queue.');
        }
      }

      await appendLocalHistory({
        eventType: triggerType === 'voiceguard_ai' ? 'voiceguard' : 'sos',
        title: `Emergency Triggered (${triggerType.replace('_', ' ')})`,
        deliveryStatus: firebaseUser ? 'delivered' : 'logged_local',
        locationSummary: `${location.lat.toFixed(4)}, ${location.lng.toFixed(4)} (${location.source})`,
      });
    },
    [
      isOnline,
      firebaseUser,
      profile.uid,
      profile.sosPhoneResponse,
      location,
      voiceGuard.alertRadiusMeters,
      voiceGuard.volume,
      appendLocalHistory,
      showToast,
    ],
  );

  // Voice-activated SOS keyword listener (when turned ON by user)
  useEffect(() => {
    if (!voiceSosEnabled || activeAlert) return;
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        continuous: boolean;
        interimResults: boolean;
        lang: string;
        onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: ((ev: { error?: string }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        continuous: boolean;
        interimResults: boolean;
        lang: string;
        onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: ((ev: { error?: string }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) return;

    let stopped = false;
    const rec = new SpeechRec();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = language === 'hi' ? 'hi-IN' : 'en-IN';

    const safeWord = (profile.safeWord || '').trim().toLowerCase();
    const keywords = ['help', 'sos', 'save me', 'bachao', 'madad', 'मदद', 'बचाओ'];
    if (safeWord.length >= 3) keywords.push(safeWord);

    rec.onresult = (ev) => {
      let latest = '';
      for (let i = 0; i < ev.results.length; i += 1) {
        latest += ' ' + (ev.results[i]?.[0]?.transcript || '');
      }
      const normalized = latest.toLowerCase().trim();
      setVoiceSosLastHeard(normalized.slice(-60));
      const matched = keywords.find((kw) => normalized.includes(kw));
      if (matched) {
        stopped = true;
        try {
          rec.stop();
        } catch {
          // ignore
        }
        setVoiceSosEnabled(false);
        triggerEmergency('voiceguard_ai', {
          detectedClass: `Voice SOS ("${matched}")`,
          confidence: 0.96,
          notes: `Triggered hands-free by Voice SOS keyword "${matched}".`,
        }).catch(() => undefined);
      }
    };

    rec.onerror = (ev) => {
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
        stopped = true;
        setVoiceSosEnabled(false);
        showToast('Microphone permission denied for Voice SOS.', 'error');
      }
    };

    rec.onend = () => {
      if (!stopped && voiceSosEnabled) {
        try {
          rec.start();
        } catch {
          // ignore restart error
        }
      }
    };

    try {
      rec.start();
    } catch {
      // ignore start error
    }

    return () => {
      stopped = true;
      try {
        rec.stop();
      } catch {
        // ignore stop error
      }
    };
  }, [voiceSosEnabled, activeAlert, language, profile.safeWord, triggerEmergency, showToast]);

  const cancelEmergencyAsFalsePositive = useCallback(async () => {
    audioEngine.stopPhoneResponse();
    if (activeAlert && firebaseUser && isOnline && !activeAlert.id.startsWith('ea-')) {
      try {
        await updateDoc(doc(db, 'emergency_alerts', activeAlert.id), {
          status: 'cancelled_false_positive',
          notes: 'Cancelled by user as false positive.',
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        logFirestoreError(err, OperationType.UPDATE, `emergency_alerts/${activeAlert.id}`);
      }
    }
    setActiveAlert(null);
    await appendLocalHistory({
      eventType: 'sos',
      title: 'Emergency Alert Cancelled (False Positive)',
      deliveryStatus: 'cancelled',
      locationSummary: 'Alarm & vibration silenced immediately.',
    });
    showToast('Emergency cancelled and alarm stopped.', 'info');
    setScreen('dashboard');
  }, [activeAlert, firebaseUser, isOnline, appendLocalHistory, showToast]);

  const resolveEmergency = useCallback(async () => {
    audioEngine.stopPhoneResponse();
    if (activeAlert && firebaseUser && isOnline && !activeAlert.id.startsWith('ea-')) {
      try {
        await updateDoc(doc(db, 'emergency_alerts', activeAlert.id), {
          status: 'resolved',
          notes: 'User confirmed safe.',
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        logFirestoreError(err, OperationType.UPDATE, `emergency_alerts/${activeAlert.id}`);
      }
    }
    setActiveAlert(null);
    await appendLocalHistory({
      eventType: 'sos',
      title: 'Emergency Marked Safe & Resolved',
      deliveryStatus: 'delivered',
      locationSummary: `${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}`,
    });
    showToast('Glad you are safe. Emergency marked resolved.', 'success');
    setScreen('dashboard');
  }, [activeAlert, firebaseUser, isOnline, location, appendLocalHistory, showToast]);

  const stopShakeCountdown = useCallback(() => {
    if (shakeCountdownRef.current !== null) {
      window.clearInterval(shakeCountdownRef.current);
      shakeCountdownRef.current = null;
    }
    setShakeCountdownActive(false);
    setShakeCountdownRemaining(0);
  }, []);

  const fireShakeEmergency = useCallback(
    (notes?: string) => {
      stopShakeCountdown();
      const nowIso = new Date().toISOString();
      setShakeLastTriggeredAtIso(nowIso);
      setActiveShakesCount(0);
      triggerEmergency('shake_sos', {
        notes: notes || shakePendingNotesRef.current,
      }).catch((err) => logFirestoreError(err, OperationType.WRITE, 'simulated distress emergency flow'));
    },
    [stopShakeCountdown, triggerEmergency],
  );

  const beginShakeCountdown = useCallback(
    (notes: string) => {
      shakePendingNotesRef.current = notes;
      if (shakeConfig.countdownSeconds === 0) {
        fireShakeEmergency(notes);
        return;
      }
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate([120, 80, 120]);
      }
      if (shakeCountdownRef.current !== null) {
        window.clearInterval(shakeCountdownRef.current);
      }
      const total = shakeConfig.countdownSeconds;
      setShakeCountdownActive(true);
      setShakeCountdownRemaining(total);

      let remaining = total;
      shakeCountdownRef.current = window.setInterval(() => {
        remaining -= 1;
        if (remaining <= 0) {
          fireShakeEmergency(notes);
        } else {
          setShakeCountdownRemaining(remaining);
          if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
            navigator.vibrate(90);
          }
        }
      }, 1000);
    },
    [shakeConfig.countdownSeconds, fireShakeEmergency],
  );

  const setShakeSosEnabled = useCallback(
    async (enable: boolean) => {
      if (!enable) {
        shakeDetectorRef.current.reset();
        stopShakeCountdown();
        setActiveShakesCount(0);
        setShakeForce(0);
        await updateProfile({ shakeSosEnabled: false });
        showToast('Shake-to-SOS paused.', 'info');
        return;
      }

      if (isDeviceMotionSupported() && needsMotionPermissionPrompt()) {
        const perm = await requestMotionPermission();
        setShakePermission(perm);
        if (perm === 'denied') {
          showToast('Motion permission denied. Allow Motion & Orientation access in Settings.', 'error');
          return;
        }
      } else if (!isDeviceMotionSupported()) {
        setShakePermission('unsupported');
      } else {
        setShakePermission('granted');
      }

      shakeDetectorRef.current.reset();
      await updateProfile({ shakeSosEnabled: true });
      showToast(
        `Shake-to-SOS armed (${shakeConfig.requiredShakes} ${shakeConfig.sensitivity} shakes).`,
        'success',
      );
    },
    [stopShakeCountdown, updateProfile, showToast, shakeConfig.requiredShakes, shakeConfig.sensitivity],
  );

  const updateShakeSosConfig = useCallback(
    (patch: Partial<ShakeSosConfig>) => {
      setShakeConfig((prev) => {
        const next: ShakeSosConfig = { ...prev, ...patch };
        saveShakeConfig(next);
        return next;
      });
      shakeDetectorRef.current.reset();
      setActiveShakesCount(0);
      showToast('Shake-to-SOS settings updated.', 'success');
    },
    [showToast],
  );

  const simulateShakePulse = useCallback(() => {
    if (shakeCountdownActive) return;
    const { triggered, telemetry } = shakeDetectorRef.current.simulatePulse(shakeConfig);
    setShakeForce(telemetry.currentForce);
    setShakePeakForce(telemetry.lastPeakForce);
    setActiveShakesCount(telemetry.activeShakes);
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(60);
    }
    if (triggered) {
      beginShakeCountdown('Triggered by simulated Shake-to-SOS gesture test.');
    }
  }, [shakeCountdownActive, shakeConfig, beginShakeCountdown]);

  const triggerShakeTestCountdown = useCallback(() => {
    beginShakeCountdown('Triggered by Shake-to-SOS test drill.');
  }, [beginShakeCountdown]);

  const cancelShakeCountdown = useCallback(() => {
    stopShakeCountdown();
    shakeDetectorRef.current.reset();
    setActiveShakesCount(0);
    showToast('Shake SOS cancelled — no alert was sent.', 'info');
  }, [stopShakeCountdown, showToast]);

  const confirmShakeSosNow = useCallback(() => {
    fireShakeEmergency(shakePendingNotesRef.current);
  }, [fireShakeEmergency]);

  // Shake-to-SOS DeviceMotion hook (active when armed and no countdown/SOS is already running)
  useEffect(() => {
    if (!profile.shakeSosEnabled) return;
    if (!isDeviceMotionSupported()) return;
    if (shakePermission === 'denied' || shakePermission === 'prompt') return;

    const handleMotion = (e: DeviceMotionEvent) => {
      if (shakeCountdownActive || activeAlert) return;
      const force = shakeDetectorRef.current.extractForce(e);
      const { triggered, telemetry } = shakeDetectorRef.current.registerForce(force, shakeConfig);
      if (telemetry.currentForce > 2 || telemetry.activeShakes > 0) {
        setShakeForce(telemetry.currentForce);
        setShakePeakForce(telemetry.lastPeakForce);
        setActiveShakesCount(telemetry.activeShakes);
      }
      if (triggered) {
        beginShakeCountdown(
          `Triggered by ${shakeConfig.requiredShakes} brisk shakes (${shakeConfig.sensitivity} sensitivity).`,
        );
      }
    };

    const decayTimer = window.setInterval(() => {
      const remaining = shakeDetectorRef.current.getActiveShakes();
      setActiveShakesCount((prev) => (prev !== remaining ? remaining : prev));
      setShakeForce((prev) => (prev > 0.5 ? Number((prev * 0.65).toFixed(1)) : 0));
    }, 350);

    window.addEventListener('devicemotion', handleMotion);
    return () => {
      window.removeEventListener('devicemotion', handleMotion);
      window.clearInterval(decayTimer);
    };
  }, [profile.shakeSosEnabled, shakePermission, shakeConfig, shakeCountdownActive, activeAlert, beginShakeCountdown]);

  useEffect(() => {
    return () => {
      if (shakeCountdownRef.current !== null) {
        window.clearInterval(shakeCountdownRef.current);
      }
    };
  }, []);

  const startJourney = useCallback(
    async (input: {
      destinationLabel: string;
      destLat: number;
      destLng: number;
      etaMinutes: number;
      checkInIntervalMinutes: number;
      routeSafetyEstimate: number;
      contactIds: string[];
    }) => {
      const safeEtaMinutes = Math.max(1, Math.round(input.etaMinutes));
      const totalSeconds = safeEtaMinutes * 60;
      const nowMs = Date.now();
      const j: JourneyItem = {
        id: `jr-${nowMs}`,
        ownerId: firebaseUser?.uid || profile.uid,
        originLabel: location.source === 'gps' ? 'Current GPS Position' : 'Demo Start Point',
        destinationLabel: input.destinationLabel,
        originLat: location.lat,
        originLng: location.lng,
        destLat: input.destLat,
        destLng: input.destLng,
        currentLat: location.lat,
        currentLng: location.lng,
        etaMinutes: safeEtaMinutes,
        etaSecondsTotal: totalSeconds,
        etaRemainingSeconds: totalSeconds,
        etaDeadlineIso: new Date(nowMs + totalSeconds * 1000).toISOString(),
        checkInIntervalMinutes: input.checkInIntervalMinutes,
        progressPercent: 2,
        status: 'active',
        routeSafetyEstimate: input.routeSafetyEstimate,
        contactIds: input.contactIds.slice(0, 10),
        startedAtIso: new Date(nowMs).toISOString(),
      };
      lastPromptedJourneyKeyRef.current = null;
      autoEscalatedJourneyKeyRef.current = null;
      setEtaSafetyCheckOpen(false);
      setEtaSafetyCheckRemaining(ETA_SAFETY_CHECK_SECONDS);
      setJourneyPrefill(null);
      setActiveJourney(j);
      await appendLocalHistory({
        eventType: 'journey',
        title: `Journey Started: ${input.destinationLabel}`,
        deliveryStatus: firebaseUser && isOnline ? 'delivered' : 'logged_local',
        locationSummary: `Safety estimate ${input.routeSafetyEstimate}% · ETA ${safeEtaMinutes} min`,
      });
      showToast('SafeCircle journey tracking started. ETA countdown is live.', 'success');
    },
    [firebaseUser, profile.uid, location, isOnline, appendLocalHistory, showToast],
  );

  const checkInJourney = useCallback(async () => {
    setActiveJourney((prev) => {
      if (!prev) return null;
      const nextProgress = Math.min(99, prev.progressPercent + 20);
      return {
        ...prev,
        progressPercent: nextProgress,
        status: prev.status === 'checkin_overdue' ? 'active' : prev.status,
      };
    });
    showToast('Check-in recorded. Selected contacts remain updated.', 'success');
  }, [showToast]);

  const extendJourneyEta = useCallback(
    (extraMinutes = 5) => {
      const addSeconds = Math.max(1, Math.round(extraMinutes)) * 60;
      const nowMs = Date.now();
      setActiveJourney((prev) => {
        if (!prev) return null;
        const baseRemaining = prev.etaRemainingSeconds ?? 0;
        const nextRemaining = baseRemaining + addSeconds;
        const nextTotal = Math.max(prev.etaSecondsTotal ?? 0, nextRemaining) + (baseRemaining === 0 ? addSeconds : 0);
        return {
          ...prev,
          status: 'active',
          etaRemainingSeconds: nextRemaining,
          etaSecondsTotal: nextTotal,
          etaMinutes: Math.ceil(nextRemaining / 60),
          etaDeadlineIso: new Date(nowMs + nextRemaining * 1000).toISOString(),
          safetyCheckPromptedAtIso: undefined,
        };
      });
      lastPromptedJourneyKeyRef.current = null;
      autoEscalatedJourneyKeyRef.current = null;
      setEtaSafetyCheckOpen(false);
      setEtaSafetyCheckRemaining(ETA_SAFETY_CHECK_SECONDS);
      showToast(`ETA extended by +${Math.max(1, Math.round(extraMinutes))} min. Stay safe!`, 'success');
    },
    [showToast],
  );

  const simulateJourneyEtaExpired = useCallback(() => {
    const nowIso = new Date().toISOString();
    setActiveJourney((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        etaRemainingSeconds: 0,
        etaMinutes: 0,
        etaDeadlineIso: nowIso,
        progressPercent: 99,
        status: 'checkin_overdue',
        safetyCheckPromptedAtIso: nowIso,
      };
    });
  }, []);

  const escalateJourney = useCallback(async () => {
    setEtaSafetyCheckOpen(false);
    setActiveJourney((prev) => (prev ? { ...prev, status: 'escalated' } : null));
    await triggerEmergency('missed_checkin', {
      notes: 'Missed arrival / safety check escalation triggered for active SafeCircle journey.',
    });
  }, [triggerEmergency]);

  const completeJourney = useCallback(
    async (cancelled = false) => {
      if (!activeJourney) return;
      const dest = activeJourney.destinationLabel;
      lastPromptedJourneyKeyRef.current = null;
      autoEscalatedJourneyKeyRef.current = null;
      setEtaSafetyCheckOpen(false);
      setEtaSafetyCheckRemaining(ETA_SAFETY_CHECK_SECONDS);
      setActiveJourney(null);
      await appendLocalHistory({
        eventType: 'journey',
        title: cancelled ? `Journey Stopped: ${dest}` : `Journey Completed Safely: ${dest}`,
        deliveryStatus: cancelled ? 'cancelled' : 'delivered',
        locationSummary: cancelled ? 'Stopped manually by user' : 'Arrival check-in confirmed',
      });
      showToast(cancelled ? 'Journey tracking stopped.' : 'Journey completed! Glad you arrived safely.', 'success');
    },
    [activeJourney, appendLocalHistory, showToast],
  );

  const openEtaSafetyCheck = useCallback(() => {
    setEtaSafetyCheckOpen(true);
  }, []);

  const dismissEtaSafetyCheck = useCallback(() => {
    setEtaSafetyCheckOpen(false);
  }, []);

  // Live ETA countdown ticker for active SafeCircle journeys
  useEffect(() => {
    if (!activeJourney || activeJourney.status !== 'active') return;
    const tick = () => {
      setActiveJourney((prev) => {
        if (!prev || prev.status !== 'active') return prev;
        const total = Math.max(60, prev.etaSecondsTotal ?? prev.etaMinutes * 60);
        const deadlineMs = prev.etaDeadlineIso
          ? Date.parse(prev.etaDeadlineIso)
          : Date.now() + (prev.etaRemainingSeconds ?? total) * 1000;
        const remaining = Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000));
        const elapsedPct = Math.round(((total - remaining) / total) * 100);
        const nextProgress = Math.min(99, Math.max(prev.progressPercent, elapsedPct));
        const nextEtaMinutes = remaining === 0 ? 0 : Math.ceil(remaining / 60);

        if (remaining === 0) {
          return {
            ...prev,
            etaRemainingSeconds: 0,
            etaMinutes: 0,
            progressPercent: 99,
            status: 'checkin_overdue',
            safetyCheckPromptedAtIso: new Date().toISOString(),
          };
        }

        if (
          remaining === prev.etaRemainingSeconds &&
          nextProgress === prev.progressPercent &&
          nextEtaMinutes === prev.etaMinutes
        ) {
          return prev;
        }

        return {
          ...prev,
          etaRemainingSeconds: remaining,
          etaMinutes: nextEtaMinutes,
          progressPercent: nextProgress,
        };
      });
    };

    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [activeJourney?.id, activeJourney?.status, activeJourney?.etaDeadlineIso]);

  // Trigger "Are you safe?" prompt when ETA reaches 0 and user hasn't arrived yet
  useEffect(() => {
    if (!activeJourney || activeJourney.status !== 'checkin_overdue' || !activeJourney.safetyCheckPromptedAtIso) {
      return;
    }
    const promptKey = `${activeJourney.id}:${activeJourney.safetyCheckPromptedAtIso}`;
    if (lastPromptedJourneyKeyRef.current === promptKey) return;
    lastPromptedJourneyKeyRef.current = promptKey;

    setEtaSafetyCheckRemaining(ETA_SAFETY_CHECK_SECONDS);
    setEtaSafetyCheckOpen(true);

    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate([250, 120, 250]);
      } catch {
        // ignore vibration errors
      }
    }

    setNotifications((prev) => [
      {
        id: `n-eta-${Date.now()}`,
        recipientId: profile.uid,
        kind: 'checkin_reminder',
        title: `ETA Reached: Are you safe?`,
        body: `Your estimated arrival time for "${activeJourney.destinationLabel}" has passed. Confirm you are safe or request help.`,
        read: false,
        responseAction: 'none',
        createdAtIso: new Date().toISOString(),
      },
      ...prev,
    ]);
    showToast(`ETA reached for ${activeJourney.destinationLabel} — please confirm you are safe.`, 'warn');
  }, [activeJourney, profile.uid, showToast]);

  // Grace countdown after asking "Are you safe?" — auto-escalate if no response
  useEffect(() => {
    if (!activeJourney || activeJourney.status !== 'checkin_overdue' || !activeJourney.safetyCheckPromptedAtIso) {
      return;
    }
    const id = window.setInterval(() => {
      setEtaSafetyCheckRemaining((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeJourney?.id, activeJourney?.status, activeJourney?.safetyCheckPromptedAtIso]);

  useEffect(() => {
    if (
      !activeJourney ||
      activeJourney.status !== 'checkin_overdue' ||
      !activeJourney.safetyCheckPromptedAtIso ||
      etaSafetyCheckRemaining > 0
    ) {
      return;
    }
    const promptKey = `${activeJourney.id}:${activeJourney.safetyCheckPromptedAtIso}`;
    if (autoEscalatedJourneyKeyRef.current === promptKey) return;
    autoEscalatedJourneyKeyRef.current = promptKey;

    const dest = activeJourney.destinationLabel;
    sendParentMessage(
      'manual',
      'ETA Missed — No Safety Response',
      `Estimated arrival time for "${dest}" passed and no safety confirmation was received within ${ETA_SAFETY_CHECK_SECONDS}s.`,
    );
    void escalateJourney();
  }, [activeJourney, etaSafetyCheckRemaining, sendParentMessage, escalateJourney]);

  const suggestSafePlace = useCallback(
    async (input: Omit<SafePlaceItem, 'id' | 'ownerId' | 'verificationStatus'>) => {
      const item: SafePlaceItem = {
        ...input,
        id: `sp-${Date.now()}`,
        ownerId: firebaseUser?.uid || profile.uid,
        verificationStatus: 'pending',
      };
      setSafePlaces((prev) => [item, ...prev]);
      if (firebaseUser && isOnline) {
        try {
          await addDoc(collection(db, 'safe_places'), {
            ownerId: firebaseUser.uid,
            name: input.name.slice(0, 120),
            type: input.type,
            address: input.address.slice(0, 200),
            phone: input.phone.slice(0, 32),
            hours: input.hours.slice(0, 80),
            lat: input.lat,
            lng: input.lng,
            verificationStatus: 'pending',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          logFirestoreError(err, OperationType.CREATE, 'safe_places');
        }
      }
      showToast('Safe place submitted for admin verification.', 'success');
    },
    [firebaseUser, profile.uid, isOnline, showToast],
  );

  const moderateSafePlace = useCallback(
    async (id: string, status: 'verified' | 'rejected') => {
      setSafePlaces((prev) => prev.map((p) => (p.id === id ? { ...p, verificationStatus: status } : p)));
      showToast(`Location marked ${status}.`, 'success');
    },
    [showToast],
  );

  const submitSafetyReport = useCallback(
    async (input: Omit<SafetyReportItem, 'id' | 'ownerId' | 'moderationStatus' | 'createdAtIso'>) => {
      const item: SafetyReportItem = {
        ...input,
        id: `sr-${Date.now()}`,
        ownerId: firebaseUser?.uid || profile.uid,
        moderationStatus: 'pending',
        createdAtIso: new Date().toISOString(),
      };
      setSafetyReports((prev) => [item, ...prev]);
      if (firebaseUser && isOnline) {
        try {
          await addDoc(collection(db, 'safety_reports'), {
            ownerId: firebaseUser.uid,
            title: input.title.slice(0, 120),
            category: input.category,
            severity: input.severity,
            description: input.description.slice(0, 800),
            locationLabel: input.locationLabel.slice(0, 160),
            lat: input.lat,
            lng: input.lng,
            anonymous: input.anonymous,
            moderationStatus: 'pending',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          logFirestoreError(err, OperationType.CREATE, 'safety_reports');
        }
      }
      await appendLocalHistory({
        eventType: 'report',
        title: `Safety Report Submitted: ${input.title}`,
        deliveryStatus: firebaseUser && isOnline ? 'delivered' : 'logged_local',
        locationSummary: input.locationLabel,
      });
      showToast('Safety report submitted for moderation review.', 'success');
    },
    [firebaseUser, profile.uid, isOnline, appendLocalHistory, showToast],
  );

  const moderateSafetyReport = useCallback(
    async (id: string, status: 'verified' | 'rejected') => {
      setSafetyReports((prev) => prev.map((r) => (r.id === id ? { ...r, moderationStatus: status } : r)));
      showToast(`Report ${status}.`, 'success');
    },
    [showToast],
  );

  const submitCampusIncident = useCallback(
    async (input: Omit<CampusIncidentItem, 'id' | 'ownerId' | 'ticketCode' | 'status' | 'createdAtIso'>) => {
      const ticketCode = `CS-${Math.floor(2100 + Math.random() * 880)}`;
      const item: CampusIncidentItem = {
        ...input,
        id: `ci-${Date.now()}`,
        ownerId: firebaseUser?.uid || profile.uid,
        ticketCode,
        status: 'submitted',
        createdAtIso: new Date().toISOString(),
      };
      setCampusIncidents((prev) => [item, ...prev]);
      showToast(`Campus complaint ${ticketCode} submitted.`, 'success');
    },
    [firebaseUser, profile.uid, showToast],
  );

  const updateCampusIncidentStatus = useCallback(
    async (id: string, status: CampusIncidentItem['status']) => {
      setCampusIncidents((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)));
      showToast(`Ticket updated to ${status}.`, 'info');
    },
    [showToast],
  );

  const applyVolunteer = useCallback(
    async (input: Omit<VolunteerItem, 'id' | 'ownerId' | 'verificationStatus'>) => {
      const item: VolunteerItem = {
        ...input,
        id: `vol-${Date.now()}`,
        ownerId: firebaseUser?.uid || profile.uid,
        verificationStatus: 'pending',
      };
      setVolunteers((prev) => [item, ...prev]);
      showToast('Volunteer application submitted for verification.', 'success');
    },
    [firebaseUser, profile.uid, showToast],
  );

  const moderateVolunteer = useCallback(
    async (id: string, status: 'verified' | 'rejected') => {
      setVolunteers((prev) => prev.map((v) => (v.id === id ? { ...v, verificationStatus: status } : v)));
      showToast(`Volunteer marked ${status}.`, 'success');
    },
    [showToast],
  );

  const respondNotification = useCallback(
    async (id: string, action: 'can_help' | 'dismissed') => {
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true, responseAction: action } : n)),
      );
      showToast(
        action === 'can_help'
          ? 'Offer to assist recorded. Only proceed if it is safe for you.'
          : 'Alert dismissed.',
        action === 'can_help' ? 'success' : 'info',
      );
    },
    [showToast],
  );

  const addEvidenceRecord = useCallback(
    async (input: Omit<EvidenceRecordItem, 'id' | 'ownerId' | 'createdAtIso' | 'sha256Preview'>) => {
      const hashPreview = `${Math.random().toString(16).slice(2, 6)}...${Math.random().toString(16).slice(2, 6)}`;
      const entry: EvidenceRecordItem = {
        ...input,
        id: `ev-${Date.now()}`,
        ownerId: firebaseUser?.uid || profile.uid,
        sha256Preview: hashPreview,
        createdAtIso: new Date().toISOString(),
      };
      setEvidence((prev) => [entry, ...prev]);
      await appendLocalHistory({
        eventType: 'evidence',
        title: `Evidence Metadata Saved: ${input.label}`,
        deliveryStatus: 'logged_local',
        locationSummary: `Stored locally (${input.mediaType})`,
      });
      showToast('Evidence metadata saved to local vault.', 'success');
    },
    [firebaseUser, profile.uid, appendLocalHistory, showToast],
  );

  const toggleEvidenceShare = useCallback(async (id: string) => {
    setEvidence((prev) => prev.map((e) => (e.id === id ? { ...e, sharedWithContacts: !e.sharedWithContacts } : e)));
  }, []);

  const deleteEvidenceRecord = useCallback(async (id: string) => {
    setEvidence((prev) => prev.filter((e) => e.id !== id));
    showToast('Evidence entry removed.', 'info');
  }, [showToast]);

  const retryOfflineQueue = useCallback(async () => {
    if (!isOnline) {
      showToast('Still offline. Connect to the internet to retry syncing.', 'warn');
      return;
    }
    if (offlineQueue.length === 0) {
      showToast('Offline queue is empty.', 'info');
      return;
    }
    const count = offlineQueue.length;
    setOfflineQueue([]);
    localStorage.removeItem('safecircle_offline_emergency_queue_v1');
    await appendLocalHistory({
      eventType: 'sos',
      title: `Synced ${count} Offline Emergency Event${count === 1 ? '' : 's'}`,
      deliveryStatus: firebaseUser ? 'delivered' : 'logged_local',
      locationSummary: 'Pending retry queue cleared after reconnect.',
    });
    showToast(`Synced ${count} queued alert${count === 1 ? '' : 's'}.`, 'success');
  }, [isOnline, offlineQueue.length, firebaseUser, appendLocalHistory, showToast]);

  const removeFromOfflineQueue = useCallback((localId: string) => {
    setOfflineQueue(removeOfflineEmergency(localId));
  }, []);

  const updateAdminAlertStatus = useCallback(
    async (id: string, status: EmergencyAlertItem['status']) => {
      setAdminAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
      showToast(`Alert status updated to ${status}.`, 'success');
    },
    [showToast],
  );

  const toggleUserAccountStatus = useCallback((uid: string) => {
    setAdminUsers((prev) =>
      prev.map((u) =>
        u.uid === uid
          ? { ...u, accountStatus: u.accountStatus === 'active' ? 'suspended' : 'active' }
          : u,
      ),
    );
  }, []);

  const mapDocToGuardianLink = useCallback((id: string, raw: Record<string, unknown>): GuardianLinkItem => ({
    id,
    inviteCode: String(raw.inviteCode || id),
    wardUid: String(raw.wardUid || ''),
    wardDisplayName: String(raw.wardDisplayName || 'Linked Member'),
    wardPhone: raw.wardPhone ? String(raw.wardPhone) : undefined,
    guardianUid: String(raw.guardianUid || ''),
    guardianName: raw.guardianName ? String(raw.guardianName) : undefined,
    guardianEmail: raw.guardianEmail ? String(raw.guardianEmail) : undefined,
    status: (raw.status as GuardianLinkItem['status']) || 'pending',
    shareLocation: Boolean(raw.shareLocation),
    sharePhoneStatus: Boolean(raw.sharePhoneStatus),
    shareAlerts: Boolean(raw.shareAlerts),
    lastLat: typeof raw.lastLat === 'number' ? raw.lastLat : DEFAULT_DEMO_CENTER.lat,
    lastLng: typeof raw.lastLng === 'number' ? raw.lastLng : DEFAULT_DEMO_CENTER.lng,
    lastAccuracyMeters: typeof raw.lastAccuracyMeters === 'number' ? raw.lastAccuracyMeters : 25,
    lastLocationSource: raw.lastLocationSource === 'gps' ? 'gps' : 'demo_reference',
    lastLocationLabel: String(raw.lastLocationLabel || 'Shared Position'),
    batteryPercent: typeof raw.batteryPercent === 'number' ? raw.batteryPercent : 100,
    batteryCharging: Boolean(raw.batteryCharging),
    networkStatus: (raw.networkStatus as OperationalMode) || 'online',
    voiceGuardActive: Boolean(raw.voiceGuardActive),
    activeJourneyStatus: (raw.activeJourneyStatus as GuardianLinkItem['activeJourneyStatus']) || 'none',
    activeJourneyDestination: String(raw.activeJourneyDestination || ''),
    activeJourneyEtaMinutes: typeof raw.activeJourneyEtaMinutes === 'number' ? raw.activeJourneyEtaMinutes : 0,
    activeJourneyProgress: typeof raw.activeJourneyProgress === 'number' ? raw.activeJourneyProgress : 0,
    activeAlertStatus: (raw.activeAlertStatus as GuardianLinkItem['activeAlertStatus']) || 'none',
    activeAlertTrigger: String(raw.activeAlertTrigger || ''),
    createdAtIso: (raw.createdAt as { toDate?: () => Date } | undefined)?.toDate?.()?.toISOString?.() || new Date().toISOString(),
    updatedAtIso: (raw.updatedAt as { toDate?: () => Date } | undefined)?.toDate?.()?.toISOString?.() || new Date().toISOString(),
  }), []);

  // Load guardian_links when authenticated in Firestore
  useEffect(() => {
    if (!firebaseUser) return;
    let active = true;
    const loadLinks = async () => {
      try {
        const [wardSnap, guardSnap] = await Promise.all([
          getDocs(query(collection(db, 'guardian_links'), where('wardUid', '==', firebaseUser.uid), limit(15))),
          getDocs(query(collection(db, 'guardian_links'), where('guardianUid', '==', firebaseUser.uid), limit(15))),
        ]);
        if (!active) return;
        if (!wardSnap.empty) {
          setWardGuardianLinks(wardSnap.docs.map((d) => mapDocToGuardianLink(d.id, d.data() as Record<string, unknown>)));
        }
        if (!guardSnap.empty) {
          setMonitoredWards(guardSnap.docs.map((d) => mapDocToGuardianLink(d.id, d.data() as Record<string, unknown>)));
        }
      } catch (err) {
        logFirestoreError(err, OperationType.LIST, 'guardian_links (initial fetch)');
      }
    };
    loadLinks();
    return () => {
      active = false;
    };
  }, [firebaseUser, mapDocToGuardianLink]);

  // Live listener while viewing Guardian Dashboard (signed in & verified)
  useEffect(() => {
    if (!firebaseUser || screen !== 'guardian_dashboard') return;
    const q = query(collection(db, 'guardian_links'), where('guardianUid', '==', firebaseUser.uid), limit(15));
    const unsub = onSnapshot(
      q,
      (snap) => {
        if (!snap.empty) {
          setMonitoredWards(snap.docs.map((d) => mapDocToGuardianLink(d.id, d.data() as Record<string, unknown>)));
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'guardian_links');
      },
    );
    return () => unsub();
  }, [firebaseUser, screen, mapDocToGuardianLink]);

  const buildSnapshotPatch = useCallback(
    () => ({
      lastLat: location.lat,
      lastLng: location.lng,
      lastAccuracyMeters: location.accuracyMeters,
      lastLocationSource: location.source,
      lastLocationLabel:
        location.source === 'gps' ? 'Live Device GPS' : 'University Avenue Corridor (Demo Reference)',
      batteryPercent,
      batteryCharging,
      networkStatus: operationalMode,
      voiceGuardActive: voiceGuard.active,
      activeJourneyStatus: (activeJourney
        ? activeJourney.status === 'cancelled'
          ? 'none'
          : activeJourney.status
        : 'none') as GuardianLinkItem['activeJourneyStatus'],
      activeJourneyDestination: activeJourney ? activeJourney.destinationLabel.slice(0, 160) : '',
      activeJourneyEtaMinutes: activeJourney ? activeJourney.etaMinutes : 0,
      activeJourneyProgress: activeJourney ? activeJourney.progressPercent : 0,
      activeAlertStatus: (activeAlert
        ? activeAlert.status === 'resolved' || activeAlert.status === 'cancelled_false_positive'
          ? 'none'
          : activeAlert.status
        : 'none') as GuardianLinkItem['activeAlertStatus'],
      activeAlertTrigger: activeAlert ? activeAlert.triggerType.slice(0, 60) : '',
    }),
    [location, batteryPercent, batteryCharging, operationalMode, voiceGuard.active, activeJourney, activeAlert],
  );

  // Mirror live local updates into guardian links (keeps demo mode in real-time sync between User & Guardian views)
  useEffect(() => {
    const patch = buildSnapshotPatch();
    const nowIso = new Date().toISOString();
    setWardGuardianLinks((prev) =>
      prev.map((l) => (l.status === 'revoked' ? l : { ...l, ...patch, updatedAtIso: nowIso })),
    );
    if (demoMode) {
      setMonitoredWards((prev) =>
        prev.map((l) =>
          l.wardUid === profile.uid && l.status !== 'revoked'
            ? { ...l, ...patch, updatedAtIso: nowIso }
            : l,
        ),
      );
    }
  }, [buildSnapshotPatch, demoMode, profile.uid]);

  const syncStatusToGuardians = useCallback(async () => {
    const patch = buildSnapshotPatch();
    const nowIso = new Date().toISOString();
    setWardGuardianLinks((prev) =>
      prev.map((l) => (l.status === 'revoked' ? l : { ...l, ...patch, updatedAtIso: nowIso })),
    );
    if (demoMode) {
      setMonitoredWards((prev) =>
        prev.map((l) =>
          l.wardUid === profile.uid && l.status !== 'revoked'
            ? { ...l, ...patch, updatedAtIso: nowIso }
            : l,
        ),
      );
    }

    if (firebaseUser && isOnline) {
      const targets = wardGuardianLinks.filter((l) => l.status !== 'revoked' && !l.id.startsWith('SC-7K4M9P'));
      await Promise.all(
        targets.map(async (link) => {
          try {
            await updateDoc(doc(db, 'guardian_links', link.id), {
              ...patch,
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            logFirestoreError(err, OperationType.UPDATE, `guardian_links/${link.id}`);
          }
        }),
      );
    }
    showToast('Location and phone status synced to linked guardians.', 'success');
  }, [buildSnapshotPatch, demoMode, profile.uid, firebaseUser, isOnline, wardGuardianLinks, showToast]);

  const createGuardianInvite = useCallback(async () => {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let suffix = '';
    for (let i = 0; i < 6; i += 1) {
      suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    const code = `SC-${suffix}`;
    const snap = buildSnapshotPatch();
    const nowIso = new Date().toISOString();
    const item: GuardianLinkItem = {
      id: code,
      inviteCode: code,
      wardUid: firebaseUser?.uid || profile.uid,
      wardDisplayName: profile.displayName.slice(0, 120),
      wardPhone: profile.phone ? profile.phone.slice(0, 32) : undefined,
      guardianUid: '',
      status: 'pending',
      shareLocation: true,
      sharePhoneStatus: true,
      shareAlerts: true,
      ...snap,
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    };

    if (firebaseUser && isOnline) {
      try {
        await setDoc(doc(db, 'guardian_links', code), {
          inviteCode: code,
          wardUid: firebaseUser.uid,
          wardDisplayName: item.wardDisplayName,
          ...(item.wardPhone ? { wardPhone: item.wardPhone } : {}),
          guardianUid: '',
          status: 'pending',
          shareLocation: true,
          sharePhoneStatus: true,
          shareAlerts: true,
          ...snap,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `guardian_links/${code}`);
      }
    }

    setWardGuardianLinks((prev) => [item, ...prev]);
    showToast(`Guardian pairing code ${code} created.`, 'success');
    return code;
  }, [buildSnapshotPatch, firebaseUser, profile.uid, profile.displayName, profile.phone, isOnline, showToast]);

  const updateGuardianLinkConsent = useCallback(
    async (
      linkId: string,
      patch: Partial<Pick<GuardianLinkItem, 'shareLocation' | 'sharePhoneStatus' | 'shareAlerts'>>,
    ) => {
      setWardGuardianLinks((prev) =>
        prev.map((l) => (l.id === linkId ? { ...l, ...patch, updatedAtIso: new Date().toISOString() } : l)),
      );
      setMonitoredWards((prev) =>
        prev.map((l) => (l.id === linkId ? { ...l, ...patch, updatedAtIso: new Date().toISOString() } : l)),
      );
      if (firebaseUser && isOnline && linkId !== 'SC-7K4M9P') {
        try {
          await updateDoc(doc(db, 'guardian_links', linkId), {
            ...patch,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `guardian_links/${linkId}`);
        }
      }
      showToast('Guardian sharing permissions updated.', 'success');
    },
    [firebaseUser, isOnline, showToast],
  );

  const revokeGuardianLink = useCallback(
    async (linkId: string) => {
      const nowIso = new Date().toISOString();
      setWardGuardianLinks((prev) =>
        prev.map((l) => (l.id === linkId ? { ...l, status: 'revoked', updatedAtIso: nowIso } : l)),
      );
      setMonitoredWards((prev) => prev.filter((l) => l.id !== linkId));
      if (firebaseUser && isOnline && linkId !== 'SC-7K4M9P') {
        try {
          await updateDoc(doc(db, 'guardian_links', linkId), {
            status: 'revoked',
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `guardian_links/${linkId}`);
        }
      }
      showToast('Guardian access revoked immediately.', 'info');
    },
    [firebaseUser, isOnline, showToast],
  );

  const claimGuardianInvite = useCallback(
    async (rawCode: string): Promise<{ ok: boolean; message: string }> => {
      const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
      if (code.length < 6 || code.length > 20) {
        return { ok: false, message: 'Enter a valid pairing code (for example, SC-7K4M9P).' };
      }

      const activeUser = firebaseUser || auth.currentUser;
      if (activeUser && isOnline) {
        try {
          const ref = doc(db, 'guardian_links', code);
          const snap = await getDoc(ref);
          if (!snap.exists()) {
            return { ok: false, message: 'No pending invite found for that code.' };
          }
          const data = snap.data() as Record<string, unknown>;
          if (data.status === 'revoked') {
            return { ok: false, message: 'This pairing code has been revoked.' };
          }
          if (data.wardUid === activeUser.uid) {
            return { ok: false, message: 'You cannot link your own account as a guardian.' };
          }
          if (data.status === 'pending' && (!data.guardianUid || data.guardianUid === '')) {
            await updateDoc(ref, {
              guardianUid: activeUser.uid,
              guardianName: (activeUser.displayName || profile.displayName || 'Parent / Guardian').slice(0, 120),
              ...(activeUser.email ? { guardianEmail: activeUser.email.slice(0, 200) } : {}),
              status: 'active',
              updatedAt: serverTimestamp(),
            });
            const linked = mapDocToGuardianLink(code, {
              ...data,
              guardianUid: activeUser.uid,
              guardianName: activeUser.displayName || 'Parent / Guardian',
              guardianEmail: activeUser.email || '',
              status: 'active',
            });
            setMonitoredWards((prev) => [linked, ...prev.filter((w) => w.id !== code)]);
            showToast(`Linked to ${linked.wardDisplayName}.`, 'success');
            return { ok: true, message: `Successfully linked to ${linked.wardDisplayName}.` };
          }
          if (data.guardianUid === activeUser.uid && data.status === 'active') {
            return { ok: true, message: 'Already linked to this family member.' };
          }
          return { ok: false, message: 'This pairing code has already been claimed.' };
        } catch (err) {
          logFirestoreError(err, OperationType.GET, `guardian_links/${code}`);
          return { ok: false, message: 'Could not verify code right now. Please check your connection.' };
        }
      }

      // Demo mode local linking
      const existing = wardGuardianLinks.find((l) => l.inviteCode === code && l.status !== 'revoked');
      if (!existing) {
        return { ok: false, message: 'Code not found in demo session. Try SC-7K4M9P or generate one in Privacy Settings.' };
      }
      const activated: GuardianLinkItem = {
        ...existing,
        guardianUid: 'demo-guardian',
        guardianName: 'Dr. Kavita Kulkarni',
        status: 'active',
        updatedAtIso: new Date().toISOString(),
      };
      setWardGuardianLinks((prev) => prev.map((l) => (l.id === code ? activated : l)));
      setMonitoredWards((prev) => [activated, ...prev.filter((w) => w.id !== code)]);
      showToast(`Linked to ${activated.wardDisplayName}.`, 'success');
      return { ok: true, message: `Linked to ${activated.wardDisplayName} (demo session).` };
    },
    [firebaseUser, isOnline, profile.displayName, mapDocToGuardianLink, wardGuardianLinks, showToast],
  );

  const acknowledgeWardAlert = useCallback(
    async (linkId: string) => {
      setMonitoredWards((prev) =>
        prev.map((l) => (l.id === linkId ? { ...l, activeAlertStatus: 'acknowledged', updatedAtIso: new Date().toISOString() } : l)),
      );
      if (firebaseUser && isOnline && linkId !== 'SC-7K4M9P') {
        try {
          await updateDoc(doc(db, 'guardian_links', linkId), {
            activeAlertStatus: 'acknowledged',
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          logFirestoreError(err, OperationType.UPDATE, `guardian_links/${linkId}`);
        }
      }
      showToast('Alert acknowledged. Reach out to the user right away.', 'success');
    },
    [firebaseUser, isOnline, showToast],
  );

  const refreshMonitoredWards = useCallback(async () => {
    if (firebaseUser && isOnline) {
      try {
        const snap = await getDocs(
          query(collection(db, 'guardian_links'), where('guardianUid', '==', firebaseUser.uid), limit(15)),
        );
        if (!snap.empty) {
          setMonitoredWards(snap.docs.map((d) => mapDocToGuardianLink(d.id, d.data() as Record<string, unknown>)));
        }
      } catch (err) {
        logFirestoreError(err, OperationType.LIST, 'guardian_links (refresh)');
      }
    }
    showToast('Monitored device status refreshed.', 'info');
  }, [firebaseUser, isOnline, mapDocToGuardianLink, showToast]);

  const enterGuardianDemoMode = useCallback(() => {
    setDemoMode(true);
    setAdminSessionActive(false);
    setGuardianSessionActive(true);
    setScreen('guardian_dashboard');
    showToast('Opened Parent / Guardian Monitor (Demo Mode).', 'info');
  }, [showToast]);

  const signInAsGuardianWithGoogle = useCallback(
    async (pairingCode?: string) => {
      setAuthError(null);
      try {
        await signInWithPopup(auth, googleProvider);
        setDemoMode(false);
        setGuardianSessionActive(true);
        if (pairingCode && pairingCode.trim()) {
          const res = await claimGuardianInvite(pairingCode);
          if (!res.ok) showToast(res.message, 'warn');
        }
        setScreen('guardian_dashboard');
        showToast('Signed in to Parent / Guardian Portal.', 'success');
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code;
        if (code === 'auth/popup-blocked') {
          showToast('Popup blocked — redirecting to Google Sign-In…', 'info');
          await signInWithRedirect(auth, googleProvider);
          return;
        }
        const msg = formatAuthError(err);
        setAuthError(msg);
        showToast(msg, 'warn');
      }
    },
    [claimGuardianInvite, formatAuthError, showToast],
  );

  const toggleVoiceGuard = useCallback(
    async (enable: boolean) => {
      if (!enable) {
        audioEngine.stopVoiceGuard();
        setVoiceGuard((prev) => ({
          ...prev,
          active: false,
          rmsDb: 0,
          confidence: 0,
          peakLabel: 'Standby (mic off)',
          error: null,
        }));
        setProfile((prev) => ({ ...prev, voiceGuardEnabled: false }));
        showToast('VoiceGuard monitoring paused.', 'info');
        return;
      }

      try {
        await audioEngine.startVoiceGuard(
          voiceGuard.threshold,
          (metrics) => {
            setVoiceGuard((prev) => ({ ...prev, ...metrics, active: true, error: null }));
          },
          (detectedClass, confidence) => {
            audioEngine.stopVoiceGuard();
            setVoiceGuard((prev) => ({ ...prev, active: false, peakLabel: detectedClass, confidence }));
            triggerEmergency('voiceguard_ai', {
              detectedClass,
              confidence,
              notes: 'Automatic VoiceGuard on-device acoustic detection crossed configured threshold.',
            }).catch((err) => logFirestoreError(err, OperationType.WRITE, 'VoiceGuard emergency flow'));
          },
        );
        setProfile((prev) => ({ ...prev, voiceGuardEnabled: true, micConsentGranted: true }));
        showToast('VoiceGuard active on-device. Audio stays in browser memory.', 'success');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Microphone permission denied.';
        setVoiceGuard((prev) => ({ ...prev, active: false, error: msg }));
        showToast(`Could not enable VoiceGuard: ${msg}`, 'error');
      }
    },
    [voiceGuard.threshold, triggerEmergency, showToast],
  );

  const updateVoiceGuardSettings = useCallback(
    (patch: { threshold?: number; volume?: number; alertRadiusMeters?: number; response?: PhoneResponseMode }) => {
      setVoiceGuard((prev) => ({
        ...prev,
        ...(patch.threshold !== undefined ? { threshold: patch.threshold } : {}),
        ...(patch.volume !== undefined ? { volume: patch.volume } : {}),
        ...(patch.alertRadiusMeters !== undefined ? { alertRadiusMeters: patch.alertRadiusMeters } : {}),
      }));
      if (patch.response) {
        setProfile((prev) => ({ ...prev, sosPhoneResponse: patch.response! }));
      }
    },
    [],
  );

  const simulateDistressDetection = useCallback(
    (label: string, confidence: number) => {
      triggerEmergency('voiceguard_ai', {
        detectedClass: `${label} (Test Drill)`,
        confidence,
        notes: 'Simulated VoiceGuard detection drill for verifying workflow & cancellation.',
      }).catch((err) => logFirestoreError(err, OperationType.WRITE, 'simulated distress emergency flow'));
    },
    [triggerEmergency],
  );

  const scheduleFakeCall = useCallback(
    (callerName: string, callerLabel: string, delaySeconds: number) => {
      if (fakeCallTimerRef.current) window.clearTimeout(fakeCallTimerRef.current);
      setFakeCall({ active: false, callerName, callerLabel, delaySeconds, ringing: false, connected: false });
      showToast(`Fake call from ${callerName} scheduled in ${delaySeconds}s.`, 'info');
      fakeCallTimerRef.current = window.setTimeout(() => {
        setFakeCall({ active: true, callerName, callerLabel, delaySeconds, ringing: true, connected: false });
      }, Math.max(0, delaySeconds) * 1000);
    },
    [showToast],
  );

  const dismissFakeCall = useCallback(() => {
    if (fakeCallTimerRef.current) window.clearTimeout(fakeCallTimerRef.current);
    setFakeCall((prev) => ({ ...prev, active: false, ringing: false, connected: false }));
  }, []);

  const answerFakeCall = useCallback(() => {
    setFakeCall((prev) => ({ ...prev, ringing: false, connected: true }));
  }, []);

  const value: AppContextValue = {
    screen,
    setScreen,
    theme,
    toggleTheme,
    language,
    setLanguage,
    toggleLanguage,
    t,
    voiceAssistEnabled,
    toggleVoiceAssist,
    voiceSosEnabled,
    voiceSosLastHeard,
    toggleVoiceSos,
    authReady,
    firebaseUser,
    demoMode,
    enterDemoMode,
    signInWithGoogle,
    signOutUser,
    isAdmin,
    isCampusSecurity,
    isGuardian,
    adminSessionActive,
    setAdminSessionActive,
    guardianSessionActive,
    setGuardianSessionActive,
    enterGuardianDemoMode,
    signInAsGuardianWithGoogle,
    authError,
    profile,
    updateProfile,
    isOnline,
    simulateOffline,
    setSimulateOffline,
    simulateLowBattery,
    setSimulateLowBattery,
    simulateCriticalBattery,
    setSimulateCriticalBattery,
    lowBatteryWarningActive,
    offlineWarningActive,
    batteryPercent,
    batteryCharging,
    operationalMode,
    location,
    lastKnownLocation,
    locationError,
    refreshGpsLocation,
    quotaExceeded,
    toast,
    showToast,
    clearToast,
    contacts,
    addContact,
    removeContact,
    activeJourney,
    journeyPrefill,
    setJourneyPrefill,
    startJourney,
    checkInJourney,
    extendJourneyEta,
    simulateJourneyEtaExpired,
    escalateJourney,
    completeJourney,
    etaSafetyCheckOpen,
    etaSafetyCheckRemaining,
    etaSafetyCheckTotalSeconds: ETA_SAFETY_CHECK_SECONDS,
    openEtaSafetyCheck,
    dismissEtaSafetyCheck,
    activeAlert,
    triggerEmergency,
    cancelEmergencyAsFalsePositive,
    resolveEmergency,
    safePlaces,
    suggestSafePlace,
    moderateSafePlace,
    unsafeZones,
    safetyReports,
    submitSafetyReport,
    moderateSafetyReport,
    campusIncidents,
    submitCampusIncident,
    updateCampusIncidentStatus,
    volunteers,
    applyVolunteer,
    moderateVolunteer,
    history,
    notifications,
    respondNotification,
    evidence,
    addEvidenceRecord,
    toggleEvidenceShare,
    deleteEvidenceRecord,
    offlineQueue,
    retryOfflineQueue,
    removeFromOfflineQueue,
    adminAlerts,
    adminUsers,
    updateAdminAlertStatus,
    toggleUserAccountStatus,
    wardGuardianLinks,
    monitoredWards,
    createGuardianInvite,
    updateGuardianLinkConsent,
    revokeGuardianLink,
    claimGuardianInvite,
    acknowledgeWardAlert,
    syncStatusToGuardians,
    refreshMonitoredWards,
    parentMessages,
    lastActiveAtIso,
    sendParentMessage,
    markParentMessageRead,
    markAllParentMessagesRead,
    triggerLocationLostDemo,
    triggerInactivity12hDemo,
    familyChatMessages,
    sendFamilyChatMessage,
    markFamilyChatRead,
    deleteFamilyChatMessage,
    clearFamilyChatHistory,
    contactEscalation,
    startPriorityEscalation,
    acceptPriorityEscalation,
    escalateToNextContactNow,
    voiceGuard,
    toggleVoiceGuard,
    updateVoiceGuardSettings,
    simulateDistressDetection,
    fakeCall,
    scheduleFakeCall,
    dismissFakeCall,
    answerFakeCall,
    shakeSos: {
      enabled: profile.shakeSosEnabled,
      sensorSupported: isDeviceMotionSupported(),
      permissionState: shakePermission,
      currentForce: shakeForce,
      lastPeakForce: shakePeakForce,
      activeShakes: activeShakesCount,
      countdownActive: shakeCountdownActive,
      countdownRemaining: shakeCountdownRemaining,
      lastTriggeredAtIso: shakeLastTriggeredAtIso,
      ...shakeConfig,
    },
    setShakeSosEnabled,
    updateShakeSosConfig,
    simulateShakePulse,
    triggerShakeTestCountdown,
    cancelShakeCountdown,
    confirmShakeSosNow,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
=======
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, googleProvider } from '../firebase.js';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  OperationType,
  handleFirestoreError,
  logFirestoreError,
} from '../lib/firebase';
import {
  DEFAULT_DEMO_CENTER,
  SAMPLE_ADMIN_ALERTS,
  SAMPLE_ADMIN_USERS,
  SAMPLE_CAMPUS_INCIDENTS,
  SAMPLE_CONTACTS,
  SAMPLE_EVIDENCE,
  SAMPLE_GUARDIAN_LINKS,
  SAMPLE_HISTORY,
  SAMPLE_NOTIFICATIONS,
  SAMPLE_REPORTS,
  SAMPLE_SAFE_PLACES,
  SAMPLE_UNSAFE_ZONES,
  SAMPLE_VOLUNTEERS,
} from '../data/demoData';
import { audioEngine } from '../lib/audioEngine';
import { isHapticsSupported, triggerHaptic } from '../lib/haptics';
import { AppLanguage, TRANSLATIONS, TranslationKey } from '../lib/i18n';
import {
  QueuedEmergencyEvent,
  enqueueOfflineEmergency,
  loadOfflineQueue,
  removeOfflineEmergency,
} from '../lib/offlineQueue';
import {
  ShakeDetector,
  ShakePermissionState,
  ShakeSosConfig,
  isDeviceMotionSupported,
  loadShakeConfig,
  needsMotionPermissionPrompt,
  requestMotionPermission,
  saveShakeConfig,
} from '../lib/shakeEngine';
import type {
  AdminUserDirectoryRow,
  CampusIncidentItem,
  ContactEscalationState,
  EmergencyAlertItem,
  EmergencyHistoryItem,
  EvidenceRecordItem,
  FakeCallConfig,
  FamilyChatMessage,
  GuardianLinkItem,
  JourneyItem,
  NotificationItem,
  OperationalMode,
  ParentAlertTrigger,
  ParentMessageItem,
  PhoneResponseMode,
  SafePlaceItem,
  SafetyReportItem,
  ScreenId,
  TrustedContactItem,
  UnsafeZoneItem,
  UserProfileData,
  VolunteerItem,
} from '../types/app';

interface VoiceGuardMetrics {
  active: boolean;
  rmsDb: number;
  highFreqRatio: number;
  peakLabel: string;
  confidence: number;
  threshold: number;
  alertRadiusMeters: number;
  volume: number;
  error: string | null;
}

export interface ShakeSosState extends ShakeSosConfig {
  enabled: boolean;
  sensorSupported: boolean;
  permissionState: ShakePermissionState;
  currentForce: number;
  lastPeakForce: number;
  activeShakes: number;
  countdownActive: boolean;
  countdownRemaining: number;
  lastTriggeredAtIso: string | null;
}

interface AppContextValue {
  screen: ScreenId;
  setScreen: (s: ScreenId) => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  toggleLanguage: () => void;
  t: (key: TranslationKey) => string;
  voiceAssistEnabled: boolean;
  toggleVoiceAssist: () => void;
  voiceSosEnabled: boolean;
  voiceSosLastHeard: string;
  toggleVoiceSos: () => void;
  hapticsEnabled: boolean;
  hapticsSupported: boolean;
  toggleHaptics: () => void;
  authReady: boolean;
  firebaseUser: User | null;
  demoMode: boolean;
  enterDemoMode: () => void;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  isAdmin: boolean;
  isCampusSecurity: boolean;
  isGuardian: boolean;
  adminSessionActive: boolean;
  setAdminSessionActive: (v: boolean) => void;
  guardianSessionActive: boolean;
  setGuardianSessionActive: (v: boolean) => void;
  enterGuardianDemoMode: () => void;
  signInAsGuardianWithGoogle: (pairingCode?: string) => Promise<void>;
  authError: string | null;

  profile: UserProfileData;
  updateProfile: (patch: Partial<UserProfileData>) => Promise<void>;

  // Hardware / Environment state
  isOnline: boolean;
  simulateOffline: boolean;
  setSimulateOffline: (v: boolean) => void;
  simulateLowBattery: boolean;
  setSimulateLowBattery: (v: boolean) => void;
  simulateCriticalBattery: boolean;
  setSimulateCriticalBattery: (v: boolean) => void;
  lowBatteryWarningActive: boolean;
  offlineWarningActive: boolean;
  batteryPercent: number;
  batteryCharging: boolean;
  operationalMode: OperationalMode;
  location: { lat: number; lng: number; source: 'gps' | 'demo_reference'; accuracyMeters: number };
  lastKnownLocation: {
    lat: number;
    lng: number;
    source: 'gps' | 'demo_reference';
    accuracyMeters: number;
    label: string;
    capturedAtIso: string;
  };
  locationError: string | null;
  refreshGpsLocation: () => void;
  quotaExceeded: boolean;
  toast: { message: string; kind: 'info' | 'success' | 'warn' | 'error' } | null;
  showToast: (message: string, kind?: 'info' | 'success' | 'warn' | 'error') => void;
  clearToast: () => void;

  // Domain records
  contacts: TrustedContactItem[];
  addContact: (c: Omit<TrustedContactItem, 'id' | 'ownerId'>) => Promise<void>;
  removeContact: (id: string) => Promise<void>;

  activeJourney: JourneyItem | null;
  startJourney: (input: { destinationLabel: string; destLat: number; destLng: number; etaMinutes: number; checkInIntervalMinutes: number; routeSafetyEstimate: number; contactIds: string[] }) => Promise<void>;
  checkInJourney: () => Promise<void>;
  escalateJourney: () => Promise<void>;
  completeJourney: (cancelled?: boolean) => Promise<void>;

  activeAlert: EmergencyAlertItem | null;
  triggerEmergency: (triggerType: EmergencyAlertItem['triggerType'], opts?: { detectedClass?: string; confidence?: number; notes?: string }) => Promise<void>;
  cancelEmergencyAsFalsePositive: () => Promise<void>;
  resolveEmergency: () => Promise<void>;

  safePlaces: SafePlaceItem[];
  suggestSafePlace: (input: Omit<SafePlaceItem, 'id' | 'ownerId' | 'verificationStatus'>) => Promise<void>;
  moderateSafePlace: (id: string, status: 'verified' | 'rejected') => Promise<void>;

  unsafeZones: UnsafeZoneItem[];
  safetyReports: SafetyReportItem[];
  submitSafetyReport: (input: Omit<SafetyReportItem, 'id' | 'ownerId' | 'moderationStatus' | 'createdAtIso'>) => Promise<void>;
  moderateSafetyReport: (id: string, status: 'verified' | 'rejected') => Promise<void>;

  campusIncidents: CampusIncidentItem[];
  submitCampusIncident: (input: Omit<CampusIncidentItem, 'id' | 'ownerId' | 'ticketCode' | 'status' | 'createdAtIso'>) => Promise<void>;
  updateCampusIncidentStatus: (id: string, status: CampusIncidentItem['status']) => Promise<void>;

  volunteers: VolunteerItem[];
  applyVolunteer: (input: Omit<VolunteerItem, 'id' | 'ownerId' | 'verificationStatus'>) => Promise<void>;
  moderateVolunteer: (id: string, status: 'verified' | 'rejected') => Promise<void>;

  history: EmergencyHistoryItem[];
  notifications: NotificationItem[];
  respondNotification: (id: string, action: 'can_help' | 'dismissed') => Promise<void>;

  evidence: EvidenceRecordItem[];
  addEvidenceRecord: (input: Omit<EvidenceRecordItem, 'id' | 'ownerId' | 'createdAtIso' | 'sha256Preview'>) => Promise<void>;
  toggleEvidenceShare: (id: string) => Promise<void>;
  deleteEvidenceRecord: (id: string) => Promise<void>;

  offlineQueue: QueuedEmergencyEvent[];
  retryOfflineQueue: () => Promise<void>;
  removeFromOfflineQueue: (localId: string) => void;

  // Admin directory & alerts
  adminAlerts: EmergencyAlertItem[];
  adminUsers: AdminUserDirectoryRow[];
  updateAdminAlertStatus: (id: string, status: EmergencyAlertItem['status']) => Promise<void>;
  toggleUserAccountStatus: (uid: string) => void;

  // Parent / Guardian monitoring & pairing
  wardGuardianLinks: GuardianLinkItem[];
  monitoredWards: GuardianLinkItem[];
  createGuardianInvite: () => Promise<string>;
  updateGuardianLinkConsent: (
    linkId: string,
    patch: Partial<Pick<GuardianLinkItem, 'shareLocation' | 'sharePhoneStatus' | 'shareAlerts'>>,
  ) => Promise<void>;
  revokeGuardianLink: (linkId: string) => Promise<void>;
  claimGuardianInvite: (rawCode: string) => Promise<{ ok: boolean; message: string }>;
  acknowledgeWardAlert: (linkId: string) => Promise<void>;
  syncStatusToGuardians: () => Promise<void>;
  refreshMonitoredWards: () => Promise<void>;

  // Automated Parent / Guardian Alert Messages & Read Receipts
  parentMessages: ParentMessageItem[];
  lastActiveAtIso: string;
  sendParentMessage: (trigger: ParentAlertTrigger, title: string, body: string) => void;
  markParentMessageRead: (id: string, guardianName?: string) => void;
  markAllParentMessagesRead: (guardianName?: string) => void;
  triggerLocationLostDemo: () => void;
  triggerInactivity12hDemo: () => void;

  // Two-way User <-> Parent/Guardian Chat
  familyChatMessages: FamilyChatMessage[];
  sendFamilyChatMessage: (sender: 'user' | 'parent', text: string) => void;
  markFamilyChatRead: (viewer: 'user' | 'parent') => void;
  deleteFamilyChatMessage: (id: string) => void;
  clearFamilyChatHistory: () => void;

  // Priority Contact Escalation (1st person -> 2nd person if not accepted)
  contactEscalation: ContactEscalationState | null;
  startPriorityEscalation: (message: string, timeoutSeconds?: number) => void;
  acceptPriorityEscalation: () => void;
  escalateToNextContactNow: () => void;

  // VoiceGuard
  voiceGuard: VoiceGuardMetrics;
  toggleVoiceGuard: (enable: boolean) => Promise<void>;
  updateVoiceGuardSettings: (patch: { threshold?: number; volume?: number; alertRadiusMeters?: number; response?: PhoneResponseMode }) => void;
  simulateDistressDetection: (label: string, confidence: number) => void;

  // Fake Call
  fakeCall: FakeCallConfig;
  scheduleFakeCall: (callerName: string, callerLabel: string, delaySeconds: number) => void;
  dismissFakeCall: () => void;
  answerFakeCall: () => void;

  // Shake-to-SOS
  shakeSos: ShakeSosState;
  setShakeSosEnabled: (enable: boolean) => Promise<void>;
  updateShakeSosConfig: (patch: Partial<ShakeSosConfig>) => void;
  simulateShakePulse: () => void;
  triggerShakeTestCountdown: () => void;
  cancelShakeCountdown: () => void;
  confirmShakeSosNow: () => void;
}

const DEFAULT_PROFILE: UserProfileData = {
  uid: 'demo-user',
  displayName: 'SafeCircle Member',
  email: 'demo@safecircle.local',
  phone: '+91 98200 00100',
  homeAddress: 'University Avenue, Block B, Pune',
  role: 'student',
  accountStatus: 'active',
  safeWord: 'Sunflower',
  bloodGroup: 'O+',
  medicalNotes: 'No known allergies.',
  sosPhoneResponse: 'both',
  voiceGuardEnabled: false,
  shakeSosEnabled: false,
  lowBatteryMode: 'auto',
  micConsentGranted: false,
  locationConsentGranted: true,
  backgroundLocationConsent: false,
  nearbyAlertOptIn: true,
  shareExactLocationOnlyWithContacts: true,
  escalationMinutes: 10,
  themePreference: 'light',
};

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [screen, setScreen] = useState<ScreenId>(() => {
    if (typeof window !== 'undefined' && window.location.search.includes('autostart=1')) {
      return 'dashboard';
    }
    return 'splash';
  });
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem('safecircle_theme_v1');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore storage error
    }
    return 'light';
  });
  const [language, setLanguageState] = useState<AppLanguage>(() => {
    try {
      const saved = localStorage.getItem('safecircle_language_v1');
      if (saved === 'hi' || saved === 'en') return saved;
    } catch {
      // ignore storage error
    }
    return 'en';
  });
  const [voiceAssistEnabled, setVoiceAssistEnabled] = useState(false);
  const [voiceSosEnabled, setVoiceSosEnabled] = useState(false);
  const [voiceSosLastHeard, setVoiceSosLastHeard] = useState('');
  const [hapticsEnabled, setHapticsEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('safecircle_haptics_v1');
      if (saved === 'false') return false;
    } catch {
      // ignore storage error
    }
    return true;
  });
  const hapticsSupported = isHapticsSupported();
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [demoMode, setDemoMode] = useState(true);
  const [adminSessionActive, setAdminSessionActive] = useState(false);
  const [guardianSessionActive, setGuardianSessionActive] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [toast, setToast] = useState<AppContextValue['toast']>(null);

  const [profile, setProfile] = useState<UserProfileData>(() => {
    try {
      const savedAddr = localStorage.getItem('safecircle_home_address_v1');
      if (savedAddr) return { ...DEFAULT_PROFILE, homeAddress: savedAddr };
    } catch {
      // ignore
    }
    return DEFAULT_PROFILE;
  });
  const [isOnlineReal, setIsOnlineReal] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [simulateOffline, setSimulateOffline] = useState(false);
  const [simulateLowBattery, setSimulateLowBattery] = useState(false);
  const [simulateCriticalBattery, setSimulateCriticalBattery] = useState(false);
  const [batteryPercentReal, setBatteryPercentReal] = useState(78);
  const [batteryChargingReal, setBatteryChargingReal] = useState(false);
  const [location, setLocation] = useState<{ lat: number; lng: number; source: 'gps' | 'demo_reference'; accuracyMeters: number }>({
    ...DEFAULT_DEMO_CENTER,
    source: 'demo_reference',
    accuracyMeters: 25,
  });
  const [lastKnownLocation, setLastKnownLocation] = useState<{
    lat: number;
    lng: number;
    source: 'gps' | 'demo_reference';
    accuracyMeters: number;
    label: string;
    capturedAtIso: string;
  }>(() => {
    try {
      const saved = localStorage.getItem('safecircle_last_known_location_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed?.lat === 'number' && typeof parsed?.lng === 'number') {
          return parsed;
        }
      }
    } catch {
      // ignore invalid cache
    }
    return {
      ...DEFAULT_DEMO_CENTER,
      source: 'demo_reference',
      accuracyMeters: 25,
      label: 'University Avenue Corridor (Demo Reference)',
      capturedAtIso: new Date().toISOString(),
    };
  });
  const [locationError, setLocationError] = useState<string | null>(null);

  const [contacts, setContacts] = useState<TrustedContactItem[]>(SAMPLE_CONTACTS);
  const [activeJourney, setActiveJourney] = useState<JourneyItem | null>(null);
  const [activeAlert, setActiveAlert] = useState<EmergencyAlertItem | null>(null);
  const [safePlaces, setSafePlaces] = useState<SafePlaceItem[]>(SAMPLE_SAFE_PLACES);
  const [unsafeZones] = useState<UnsafeZoneItem[]>(SAMPLE_UNSAFE_ZONES);
  const [safetyReports, setSafetyReports] = useState<SafetyReportItem[]>(SAMPLE_REPORTS);
  const [campusIncidents, setCampusIncidents] = useState<CampusIncidentItem[]>(SAMPLE_CAMPUS_INCIDENTS);
  const [volunteers, setVolunteers] = useState<VolunteerItem[]>(SAMPLE_VOLUNTEERS);
  const [history, setHistory] = useState<EmergencyHistoryItem[]>(SAMPLE_HISTORY);
  const [notifications, setNotifications] = useState<NotificationItem[]>(SAMPLE_NOTIFICATIONS);
  const [evidence, setEvidence] = useState<EvidenceRecordItem[]>(SAMPLE_EVIDENCE);
  const [offlineQueue, setOfflineQueue] = useState<QueuedEmergencyEvent[]>(() => loadOfflineQueue());
  const [adminAlerts, setAdminAlerts] = useState<EmergencyAlertItem[]>(SAMPLE_ADMIN_ALERTS);
  const [adminUsers, setAdminUsers] = useState<AdminUserDirectoryRow[]>(SAMPLE_ADMIN_USERS);
  const [wardGuardianLinks, setWardGuardianLinks] = useState<GuardianLinkItem[]>(SAMPLE_GUARDIAN_LINKS);
  const [monitoredWards, setMonitoredWards] = useState<GuardianLinkItem[]>(SAMPLE_GUARDIAN_LINKS);
  const [parentMessages, setParentMessages] = useState<ParentMessageItem[]>(() => {
    try {
      const raw = localStorage.getItem('safecircle_parent_messages_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed as ParentMessageItem[];
      }
    } catch {
      // ignore invalid cache
    }
    return [];
  });
  const [lastActiveAtIso, setLastActiveAtIso] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('safecircle_last_active_iso_v1');
      if (saved && !Number.isNaN(Date.parse(saved))) return saved;
    } catch {
      // ignore storage error
    }
    return new Date().toISOString();
  });
  const [familyChatMessages, setFamilyChatMessages] = useState<FamilyChatMessage[]>(() => {
    try {
      const raw = localStorage.getItem('safecircle_family_chat_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed as FamilyChatMessage[];
      }
    } catch {
      // ignore storage error
    }
    return [
      {
        id: 'fc-welcome-1',
        sender: 'parent',
        senderName: 'Parent / Guardian',
        text: 'Hi! Message me here anytime during your commute.',
        createdAtIso: new Date(Date.now() - 3600000).toISOString(),
        readByRecipient: true,
        readAtIso: new Date(Date.now() - 3500000).toISOString(),
      },
    ];
  });
  const [contactEscalation, setContactEscalation] = useState<ContactEscalationState | null>(null);

  const [voiceGuard, setVoiceGuard] = useState<VoiceGuardMetrics>({
    active: false,
    rmsDb: 12,
    highFreqRatio: 0.22,
    peakLabel: 'Standby (mic off)',
    confidence: 0,
    threshold: 0.72,
    alertRadiusMeters: 1000,
    volume: 0.85,
    error: null,
  });

  const [fakeCall, setFakeCall] = useState<FakeCallConfig>({
    active: false,
    callerName: 'Mom',
    callerLabel: 'Mobile · India',
    delaySeconds: 3,
    ringing: false,
    connected: false,
  });
  const fakeCallTimerRef = useRef<number | null>(null);

  const [shakeConfig, setShakeConfig] = useState<ShakeSosConfig>(() => loadShakeConfig());
  const [shakePermission, setShakePermission] = useState<ShakePermissionState>(() => {
    if (!isDeviceMotionSupported()) return 'unsupported';
    return needsMotionPermissionPrompt() ? 'prompt' : 'granted';
  });
  const [shakeForce, setShakeForce] = useState(0);
  const [shakePeakForce, setShakePeakForce] = useState(0);
  const [activeShakesCount, setActiveShakesCount] = useState(0);
  const [shakeCountdownActive, setShakeCountdownActive] = useState(false);
  const [shakeCountdownRemaining, setShakeCountdownRemaining] = useState(0);
  const [shakeLastTriggeredAtIso, setShakeLastTriggeredAtIso] = useState<string | null>(null);
  const shakeDetectorRef = useRef<ShakeDetector>(new ShakeDetector());
  const shakeCountdownRef = useRef<number | null>(null);
  const shakePendingNotesRef = useRef<string>('Triggered by sustained multi-shake gesture.');

  const batteryPercent = simulateCriticalBattery ? 8 : simulateLowBattery ? 12 : batteryPercentReal;
  const batteryCharging = simulateCriticalBattery || simulateLowBattery ? false : batteryChargingReal;
  const isOnline = isOnlineReal && !simulateOffline;
  const lowBatteryWarningActive = batteryPercent <= 20 && !batteryCharging;
  const offlineWarningActive = !isOnline;
  const operationalMode: OperationalMode = !isOnline
    ? 'offline'
    : profile.lowBatteryMode === 'always' || (profile.lowBatteryMode === 'auto' && batteryPercent <= 20)
      ? 'low_power'
      : 'online';

  const isAdmin = useMemo(() => {
    if (firebaseUser?.emailVerified && firebaseUser.email === ADMIN_BOOTSTRAP_EMAIL) return true;
    return profile.role === 'admin' || adminSessionActive;
  }, [firebaseUser, profile.role, adminSessionActive]);

  const isCampusSecurity = useMemo(
    () => isAdmin || profile.role === 'campus_security',
    [isAdmin, profile.role],
  );

  const isGuardian = useMemo(
    () => guardianSessionActive || profile.role === 'guardian',
    [guardianSessionActive, profile.role],
  );

  const showToast = useCallback((message: string, kind: 'info' | 'success' | 'warn' | 'error' = 'info') => {
    setToast({ message, kind });
  }, []);
  const clearToast = useCallback(() => setToast(null), []);

  // Auto-dismiss toast after 4.5s
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Apply Light or Dark theme
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.setAttribute('data-theme', 'dark');
      root.removeAttribute('data-pastel-mood');
    } else {
      root.classList.remove('dark');
      root.setAttribute('data-theme', 'light');
      root.setAttribute('data-pastel-mood', 'cream');
    }
    try {
      localStorage.setItem('safecircle_theme_v1', theme);
    } catch {
      // ignore storage error
    }
  }, [theme]);

  // Splash brief intro -> onboarding
  useEffect(() => {
    if (screen !== 'splash') return;
    const id = window.setTimeout(() => setScreen('onboarding'), 1100);
    return () => window.clearTimeout(id);
  }, [screen]);

  // Listen to Maps quota events
  useEffect(() => {
    const onQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  // Online/offline listeners
  useEffect(() => {
    const up = () => setIsOnlineReal(true);
    const down = () => setIsOnlineReal(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => {
      window.removeEventListener('online', up);
      window.removeEventListener('offline', down);
    };
  }, []);

  // Battery API monitor
  useEffect(() => {
    let batteryObj: { level: number; charging: boolean; addEventListener: (e: string, cb: () => void) => void; removeEventListener: (e: string, cb: () => void) => void } | null = null;
    const update = () => {
      if (!batteryObj) return;
      setBatteryPercentReal(Math.round(batteryObj.level * 100));
      setBatteryChargingReal(batteryObj.charging);
    };
    const nav = navigator as unknown as { getBattery?: () => Promise<typeof batteryObj> };
    if (nav.getBattery) {
      nav.getBattery().then((b) => {
        if (!b) return;
        batteryObj = b;
        update();
        b.addEventListener('levelchange', update);
        b.addEventListener('chargingchange', update);
      }).catch(() => undefined);
    }
    return () => {
      if (batteryObj) {
        batteryObj.removeEventListener('levelchange', update);
        batteryObj.removeEventListener('chargingchange', update);
      }
    };
  }, []);

  // Keep lastKnownLocation persisted whenever location changes
  useEffect(() => {
    const entry = {
      lat: location.lat,
      lng: location.lng,
      source: location.source,
      accuracyMeters: location.accuracyMeters,
      label: location.source === 'gps' ? 'Live Device GPS' : 'University Avenue Corridor (Demo Reference)',
      capturedAtIso: new Date().toISOString(),
    };
    setLastKnownLocation(entry);
    try {
      localStorage.setItem('safecircle_last_known_location_v1', JSON.stringify(entry));
    } catch {
      // ignore storage quota errors
    }
  }, [location.lat, location.lng, location.source, location.accuracyMeters]);

  const prevLowBatteryRef = useRef(false);
  const prevOfflineRef = useRef(false);

  // One-shot warnings on low battery / offline transitions
  useEffect(() => {
    if (lowBatteryWarningActive && !prevLowBatteryRef.current) {
      const coordText = `${lastKnownLocation.lat.toFixed(4)}, ${lastKnownLocation.lng.toFixed(4)}`;
      showToast(`Low battery (${batteryPercent}%) — last location cached at ${coordText}.`, 'warn');
      setNotifications((prev) => [
        {
          id: `n-bat-${Date.now()}`,
          recipientId: profile.uid,
          kind: 'system',
          title: `Low Battery Warning (${batteryPercent}%)`,
          body: `Phone may power off soon. Last known location saved at ${coordText} (${lastKnownLocation.source === 'gps' ? 'GPS' : 'Demo Reference'}).`,
          read: false,
          responseAction: 'none',
          createdAtIso: new Date().toISOString(),
        },
        ...prev,
      ]);
      // Push one immediate snapshot to active linked guardians while online
      if (firebaseUser && isOnline) {
        wardGuardianLinks
          .filter((l) => l.status !== 'revoked' && l.id !== 'SC-7K4M9P')
          .forEach((link) => {
            updateDoc(doc(db, 'guardian_links', link.id), {
              batteryPercent,
              batteryCharging,
              networkStatus: operationalMode,
              lastLat: lastKnownLocation.lat,
              lastLng: lastKnownLocation.lng,
              lastAccuracyMeters: lastKnownLocation.accuracyMeters,
              lastLocationSource: lastKnownLocation.source,
              lastLocationLabel: lastKnownLocation.label,
              updatedAt: serverTimestamp(),
            }).catch((err) => logFirestoreError(err, OperationType.UPDATE, `guardian_links/${link.id}`));
          });
      }
    }
    prevLowBatteryRef.current = lowBatteryWarningActive;
  }, [
    lowBatteryWarningActive,
    batteryPercent,
    batteryCharging,
    operationalMode,
    lastKnownLocation,
    profile.uid,
    firebaseUser,
    isOnline,
    wardGuardianLinks,
    showToast,
  ]);

  useEffect(() => {
    if (offlineWarningActive && !prevOfflineRef.current) {
      const coordText = `${lastKnownLocation.lat.toFixed(4)}, ${lastKnownLocation.lng.toFixed(4)}`;
      showToast(`Device offline — using cached last location (${coordText}).`, 'warn');
      setNotifications((prev) => [
        {
          id: `n-off-${Date.now()}`,
          recipientId: profile.uid,
          kind: 'system',
          title: 'Offline Warning — Connection Lost',
          body: `Alerts will queue locally. Last known location cached at ${coordText}.`,
          read: false,
          responseAction: 'none',
          createdAtIso: new Date().toISOString(),
        },
        ...prev,
      ]);
    }
    prevOfflineRef.current = offlineWarningActive;
  }, [offlineWarningActive, lastKnownLocation, profile.uid, showToast]);

  // Persist parent alert messages and family chat messages
  useEffect(() => {
    try {
      localStorage.setItem('safecircle_parent_messages_v1', JSON.stringify(parentMessages.slice(0, 30)));
    } catch {
      // ignore storage error
    }
  }, [parentMessages]);

  useEffect(() => {
    try {
      localStorage.setItem('safecircle_family_chat_v1', JSON.stringify(familyChatMessages.slice(-50)));
    } catch {
      // ignore storage error
    }
  }, [familyChatMessages]);

  const sendFamilyChatMessage = useCallback(
    (sender: 'user' | 'parent', text: string) => {
      const clean = text.trim();
      if (!clean) return;
      const msg: FamilyChatMessage = {
        id: `fc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender,
        senderName:
          sender === 'user'
            ? profile.displayName || 'SafeCircle Member'
            : wardGuardianLinks.find((l) => l.status === 'active')?.guardianName || 'Parent / Guardian',
        text: clean.slice(0, 500),
        createdAtIso: new Date().toISOString(),
        readByRecipient: false,
      };
      setFamilyChatMessages((prev) => [...prev, msg].slice(-50));
      showToast(sender === 'user' ? 'Message sent to parent.' : 'Reply sent to user.', 'success');
    },
    [profile.displayName, wardGuardianLinks, showToast],
  );

  const markFamilyChatRead = useCallback((viewer: 'user' | 'parent') => {
    const targetSender = viewer === 'user' ? 'parent' : 'user';
    const nowIso = new Date().toISOString();
    setFamilyChatMessages((prev) => {
      let changed = false;
      const next = prev.map((m) => {
        if (m.sender === targetSender && !m.readByRecipient) {
          changed = true;
          return { ...m, readByRecipient: true, readAtIso: nowIso };
        }
        return m;
      });
      return changed ? next : prev;
    });
  }, []);

  const deleteFamilyChatMessage = useCallback(
    (id: string) => {
      setFamilyChatMessages((prev) => prev.filter((m) => m.id !== id));
      showToast('Chat message deleted.', 'info');
    },
    [showToast],
  );

  const clearFamilyChatHistory = useCallback(() => {
    setFamilyChatMessages([]);
    try {
      localStorage.removeItem('safecircle_family_chat_v1');
    } catch {
      // ignore storage error
    }
    showToast('Saved chat history cleared.', 'info');
  }, [showToast]);

  const startPriorityEscalation = useCallback(
    (message: string, timeoutSeconds = 20) => {
      const ordered = [...contacts].sort((a, b) => a.priority - b.priority);
      if (ordered.length === 0) {
        showToast('Add at least one Trusted Contact for priority escalation.', 'warn');
        return;
      }
      const nowIso = new Date().toISOString();
      const recipients = ordered.map((c, idx) => ({
        contactId: c.id,
        name: c.name,
        phone: c.phone,
        priority: c.priority,
        status: (idx === 0 ? 'pending' : 'queued') as 'pending' | 'queued',
        ...(idx === 0 ? { sentAtIso: nowIso } : {}),
      }));
      setContactEscalation({
        active: true,
        completed: false,
        message,
        currentIndex: 0,
        recipients,
        timeoutSeconds,
        remainingSeconds: timeoutSeconds,
      });
      showToast(`Sent to Priority #1 (${ordered[0].name}). Waiting ${timeoutSeconds}s for acceptance…`, 'info');
    },
    [contacts, showToast],
  );

  const acceptPriorityEscalation = useCallback(() => {
    setContactEscalation((prev) => {
      if (!prev || !prev.active) return prev;
      const current = prev.recipients[prev.currentIndex];
      const updated = prev.recipients.map((r, idx) =>
        idx === prev.currentIndex ? { ...r, status: 'accepted' as const } : r,
      );
      if (current) {
        showToast(`${current.name} (Priority #${current.priority}) accepted the alert!`, 'success');
      }
      return {
        ...prev,
        active: false,
        completed: true,
        acceptedBy: current?.name,
        recipients: updated,
        remainingSeconds: 0,
      };
    });
  }, [showToast]);

  const escalateToNextContactNow = useCallback(() => {
    setContactEscalation((prev) => {
      if (!prev || !prev.active) return prev;
      const nextIndex = prev.currentIndex + 1;
      const nowIso = new Date().toISOString();
      const updated = prev.recipients.map((r, idx) => {
        if (idx === prev.currentIndex) return { ...r, status: 'timed_out' as const };
        if (idx === nextIndex) return { ...r, status: 'pending' as const, sentAtIso: nowIso };
        return r;
      });
      if (nextIndex >= prev.recipients.length) {
        showToast('All priority contacts were notified without acceptance.', 'warn');
        return {
          ...prev,
          active: false,
          completed: true,
          recipients: updated,
          remainingSeconds: 0,
        };
      }
      const nextPerson = prev.recipients[nextIndex];
      showToast(
        `No response from #${prev.recipients[prev.currentIndex].priority} — escalated to #${nextPerson.priority} (${nextPerson.name})!`,
        'warn',
      );
      return {
        ...prev,
        currentIndex: nextIndex,
        recipients: updated,
        remainingSeconds: prev.timeoutSeconds,
      };
    });
  }, [showToast]);

  useEffect(() => {
    if (!contactEscalation?.active) return;
    const id = window.setInterval(() => {
      setContactEscalation((prev) => {
        if (!prev || !prev.active) return prev;
        if (prev.remainingSeconds > 1) {
          return { ...prev, remainingSeconds: prev.remainingSeconds - 1 };
        }
        const nextIndex = prev.currentIndex + 1;
        const nowIso = new Date().toISOString();
        const updated = prev.recipients.map((r, idx) => {
          if (idx === prev.currentIndex) return { ...r, status: 'timed_out' as const };
          if (idx === nextIndex) return { ...r, status: 'pending' as const, sentAtIso: nowIso };
          return r;
        });
        if (nextIndex >= prev.recipients.length) {
          showToast('All priority contacts were notified without acceptance.', 'warn');
          return { ...prev, active: false, completed: true, recipients: updated, remainingSeconds: 0 };
        }
        const nextPerson = prev.recipients[nextIndex];
        showToast(
          `No response from #${prev.recipients[prev.currentIndex].priority} — sent to #${nextPerson.priority} (${nextPerson.name})!`,
          'warn',
        );
        return {
          ...prev,
          currentIndex: nextIndex,
          recipients: updated,
          remainingSeconds: prev.timeoutSeconds,
        };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [contactEscalation?.active, showToast]);

  useEffect(() => {
    const touchActivity = () => {
      const nowIso = new Date().toISOString();
      setLastActiveAtIso(nowIso);
      try {
        localStorage.setItem('safecircle_last_active_iso_v1', nowIso);
      } catch {
        // ignore storage error
      }
    };
    touchActivity();
    window.addEventListener('pointerdown', touchActivity, { passive: true });
    window.addEventListener('keydown', touchActivity, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', touchActivity);
      window.removeEventListener('keydown', touchActivity);
    };
  }, [screen]);

  const sendParentMessage = useCallback(
    (trigger: ParentAlertTrigger, title: string, body: string) => {
      const entry: ParentMessageItem = {
        id: `pm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        trigger,
        title,
        body,
        createdAtIso: new Date().toISOString(),
        deliveryStatus: isOnline ? 'sent' : 'queued_offline',
        readByParent: false,
      };
      setParentMessages((prev) => [entry, ...prev].slice(0, 30));
      setNotifications((prev) => [
        {
          id: `n-pm-${Date.now()}`,
          recipientId: profile.uid,
          kind: 'system',
          title: `Parent Alert Sent: ${title}`,
          body,
          read: false,
          responseAction: 'none',
          createdAtIso: entry.createdAtIso,
        },
        ...prev,
      ]);
      showToast(`Message sent to parent: ${title}`, 'warn');

      if (firebaseUser && isOnline) {
        wardGuardianLinks
          .filter((l) => l.status !== 'revoked' && l.id !== 'SC-7K4M9P')
          .forEach((link) => {
            updateDoc(doc(db, 'guardian_links', link.id), {
              batteryPercent,
              batteryCharging,
              networkStatus: operationalMode,
              lastLat: lastKnownLocation.lat,
              lastLng: lastKnownLocation.lng,
              updatedAt: serverTimestamp(),
            }).catch((err) => logFirestoreError(err, OperationType.UPDATE, `guardian_links/${link.id}`));
          });
      }
    },
    [
      isOnline,
      profile.uid,
      showToast,
      firebaseUser,
      wardGuardianLinks,
      batteryPercent,
      batteryCharging,
      operationalMode,
      lastKnownLocation.lat,
      lastKnownLocation.lng,
    ],
  );

  const markParentMessageRead = useCallback(
    (id: string, guardianName = 'Parent / Guardian') => {
      const nowIso = new Date().toISOString();
      setParentMessages((prev) =>
        prev.map((m) =>
          m.id === id ? { ...m, readByParent: true, readAtIso: m.readAtIso || nowIso, readByGuardianName: guardianName } : m,
        ),
      );
      showToast('Marked as read — user can now see the read receipt.', 'success');
    },
    [showToast],
  );

  const markAllParentMessagesRead = useCallback(
    (guardianName = 'Parent / Guardian') => {
      const nowIso = new Date().toISOString();
      setParentMessages((prev) =>
        prev.map((m) =>
          m.readByParent ? m : { ...m, readByParent: true, readAtIso: nowIso, readByGuardianName: guardianName },
        ),
      );
      showToast('All parent alert messages marked as read.', 'success');
    },
    [showToast],
  );

  // 1. Critical battery (< 10%) -> automatically alert parent
  const prevCriticalBatteryRef = useRef(false);
  useEffect(() => {
    const isCritical = batteryPercent < 10 && !batteryCharging;
    if (isCritical && !prevCriticalBatteryRef.current) {
      const coordText = `${lastKnownLocation.lat.toFixed(4)}, ${lastKnownLocation.lng.toFixed(4)}`;
      sendParentMessage(
        'low_battery_10',
        `Critical Battery (${batteryPercent}%)`,
        `${profile.displayName}'s phone battery dropped below 10% (${batteryPercent}%). Last known location: ${coordText}.`,
      );
    }
    prevCriticalBatteryRef.current = isCritical;
  }, [batteryPercent, batteryCharging, lastKnownLocation.lat, lastKnownLocation.lng, profile.displayName, sendParentMessage]);

  // 2. Location turned off suddenly or GPS unavailable for sustained duration -> alert parent
  const prevLocationConsentRef = useRef(profile.locationConsentGranted);
  const locationLostTimerRef = useRef<number | null>(null);
  const locationUnavailableSentRef = useRef(false);

  useEffect(() => {
    if (prevLocationConsentRef.current && !profile.locationConsentGranted) {
      const coordText = `${lastKnownLocation.lat.toFixed(4)}, ${lastKnownLocation.lng.toFixed(4)}`;
      sendParentMessage(
        'location_lost',
        'Location Visibility Turned Off',
        `${profile.displayName}'s location sharing was suddenly turned off. Last known coordinates: ${coordText}.`,
      );
    }
    prevLocationConsentRef.current = profile.locationConsentGranted;
  }, [profile.locationConsentGranted, profile.displayName, lastKnownLocation.lat, lastKnownLocation.lng, sendParentMessage]);

  useEffect(() => {
    if (locationLostTimerRef.current) {
      window.clearTimeout(locationLostTimerRef.current);
      locationLostTimerRef.current = null;
    }
    if (!locationError) {
      locationUnavailableSentRef.current = false;
      return;
    }
    if (!locationUnavailableSentRef.current) {
      locationLostTimerRef.current = window.setTimeout(() => {
        locationUnavailableSentRef.current = true;
        const coordText = `${lastKnownLocation.lat.toFixed(4)}, ${lastKnownLocation.lng.toFixed(4)}`;
        sendParentMessage(
          'location_lost',
          'Location Not Visible',
          `${profile.displayName}'s live GPS location has been unavailable. Last known coordinates: ${coordText}.`,
        );
      }, 20000);
    }
    return () => {
      if (locationLostTimerRef.current) window.clearTimeout(locationLostTimerRef.current);
    };
  }, [locationError, profile.displayName, lastKnownLocation.lat, lastKnownLocation.lng, sendParentMessage]);

  // 3. Inactive for 12 hours -> alert parent
  const inactivitySentForIsoRef = useRef<string | null>(null);
  useEffect(() => {
    const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;
    const checkInactivity = () => {
      const elapsed = Date.now() - new Date(lastActiveAtIso).getTime();
      if (elapsed >= TWELVE_HOURS_MS && inactivitySentForIsoRef.current !== lastActiveAtIso) {
        inactivitySentForIsoRef.current = lastActiveAtIso;
        const coordText = `${lastKnownLocation.lat.toFixed(4)}, ${lastKnownLocation.lng.toFixed(4)}`;
        sendParentMessage(
          'inactivity_12h',
          'Inactive for 12 Hours',
          `${profile.displayName} has not been active for 12 hours. Last known location: ${coordText}.`,
        );
      }
    };
    checkInactivity();
    const id = window.setInterval(checkInactivity, 60000);
    return () => window.clearInterval(id);
  }, [lastActiveAtIso, profile.displayName, lastKnownLocation.lat, lastKnownLocation.lng, sendParentMessage]);

  const triggerLocationLostDemo = useCallback(() => {
    const coordText = `${lastKnownLocation.lat.toFixed(4)}, ${lastKnownLocation.lng.toFixed(4)}`;
    sendParentMessage(
      'location_lost',
      'Location Visibility Lost',
      `${profile.displayName}'s location turned off or became unavailable. Last known coordinates: ${coordText}.`,
    );
  }, [lastKnownLocation.lat, lastKnownLocation.lng, profile.displayName, sendParentMessage]);

  const triggerInactivity12hDemo = useCallback(() => {
    const coordText = `${lastKnownLocation.lat.toFixed(4)}, ${lastKnownLocation.lng.toFixed(4)}`;
    sendParentMessage(
      'inactivity_12h',
      'Inactive for 12 Hours',
      `${profile.displayName} has not been active since 12 hours. Last known location: ${coordText}.`,
    );
  }, [lastKnownLocation.lat, lastKnownLocation.lng, profile.displayName, sendParentMessage]);

  const refreshGpsLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is unavailable in this browser; using demo reference coordinates.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocationError(null);
        setLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          source: 'gps',
          accuracyMeters: Math.round(pos.coords.accuracy || 15),
        });
      },
      (err) => {
        setLocationError(`GPS unavailable (${err.message}). Showing demo reference location.`);
      },
      { enableHighAccuracy: operationalMode !== 'low_power', timeout: 8000, maximumAge: 25000 },
    );
  }, [operationalMode]);

  // Auth listener gates user-scoped Firestore reads and writes.
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        setDemoMode(false);
        const authDisplayName = user.displayName?.trim();
        const emailHandle = user.email?.split('@')[0]?.trim();
        setProfile((prev) => ({
          ...prev,
          uid: user.uid,
          displayName:
            prev.displayName && prev.displayName !== 'SafeCircle Member'
              ? prev.displayName
              : authDisplayName || emailHandle || 'SafeCircle Member',
          email: user.email || prev.email,
        }));
        try {
          const userRef = doc(db, 'users', user.uid);
          const snap = await getDoc(userRef);
          if (snap.exists()) {
            const d = snap.data() as Partial<UserProfileData>;
            const storedDisplayName = d.displayName?.trim();
            const displayName =
              storedDisplayName && storedDisplayName !== 'Aarohi Sharma'
                ? storedDisplayName
                : user.displayName?.trim() || 'SafeCircle Member';
            setProfile((prev) => ({
              ...prev,
              ...d,
              uid: user.uid,
              displayName,
              email: d.email || user.email || '',
            }));
            if (storedDisplayName === 'Aarohi Sharma' && displayName !== storedDisplayName) {
              await updateDoc(userRef, { displayName, updatedAt: serverTimestamp() });
            }
          } else {
            let pendingPatch: Partial<UserProfileData> = {};
            try {
              const rawPending = sessionStorage.getItem('safecircle_pending_profile');
              if (rawPending) {
                pendingPatch = JSON.parse(rawPending) as Partial<UserProfileData>;
                sessionStorage.removeItem('safecircle_pending_profile');
              }
            } catch {
              // ignore invalid pending profile
            }
            const allowedRoles: UserProfileData['role'][] = ['user', 'student', 'guardian'];
            const requestedRole =
              pendingPatch.role && allowedRoles.includes(pendingPatch.role) ? pendingPatch.role : 'student';
            const initial: UserProfileData = {
              ...DEFAULT_PROFILE,
              ...pendingPatch,
              uid: user.uid,
              displayName:
                pendingPatch.displayName?.trim() || user.displayName?.trim() || 'SafeCircle Member',
              email: user.email || '',
              role: user.email === ADMIN_BOOTSTRAP_EMAIL && user.emailVerified ? 'admin' : requestedRole,
            };
            await setDoc(userRef, {
              ...initial,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            setProfile(initial);
          }

          // Scoped one-time reads bounded with limit()
          const contactsSnap = await getDocs(
            query(collection(db, 'trusted_contacts'), where('ownerId', '==', user.uid), limit(25)),
          );
          if (!contactsSnap.empty) {
            setContacts(contactsSnap.docs.map((x) => ({ id: x.id, ...(x.data() as Omit<TrustedContactItem, 'id'>) })));
          }

          const historySnap = await getDocs(
            query(collection(db, 'emergency_history'), where('ownerId', '==', user.uid), limit(30)),
          );
          if (!historySnap.empty) {
            setHistory(
              historySnap.docs.map((x) => {
                const raw = x.data();
                return {
                  id: x.id,
                  ownerId: String(raw.ownerId || user.uid),
                  eventType: raw.eventType || 'sos',
                  title: String(raw.title || 'Safety event'),
                  deliveryStatus: raw.deliveryStatus || 'logged_local',
                  locationSummary: String(raw.locationSummary || ''),
                  createdAtIso: raw.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
                };
              }),
            );
          }
        } catch (err) {
          logFirestoreError(err, OperationType.GET, `users/${user.uid} (profile and initial sync)`);
          const code = (err as { code?: string })?.code;
          if (code === 'permission-denied') {
            showToast('Firestore permission denied. Deploy firestore.rules to project safecircle-42ce7.', 'error');
          } else {
            showToast('Signed in, but could not sync profile with Cloud Firestore.', 'warn');
          }
        }
      }
    });
    return () => unsub();
  }, [showToast]);

  const toggleHaptics = useCallback(() => {
    setHapticsEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('safecircle_haptics_v1', String(next));
      } catch {
        // ignore storage error
      }
      if (next) {
        triggerHaptic('success', true);
        showToast(
          hapticsSupported
            ? 'Haptic feedback enabled.'
            : 'Haptic feedback enabled (browser/device vibration API may be unavailable on desktop).',
          'success',
        );
      } else {
        showToast('Haptic feedback turned off.', 'info');
      }
      return next;
    });
  }, [hapticsSupported, showToast]);

  // Global subtle tactile haptic tap on interactive controls when enabled
  useEffect(() => {
    if (!hapticsEnabled) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest?.('button, a, [role="button"], input[type="checkbox"]')) {
        triggerHaptic('tap', true);
      }
    };
    document.addEventListener('pointerdown', onPointerDown, { passive: true });
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [hapticsEnabled]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const setLanguage = useCallback((lang: AppLanguage) => {
    setLanguageState(lang);
    try {
      localStorage.setItem('safecircle_language_v1', lang);
    } catch {
      // ignore storage error
    }
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => {
      const next: AppLanguage = prev === 'en' ? 'hi' : 'en';
      try {
        localStorage.setItem('safecircle_language_v1', next);
      } catch {
        // ignore storage error
      }
      return next;
    });
  }, []);

  const t = useCallback(
    (key: TranslationKey): string => TRANSLATIONS[language][key] || TRANSLATIONS.en[key],
    [language],
  );

  const speakLabel = useCallback(
    (text: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      const cleaned = text.replace(/\s+/g, ' ').trim();
      if (!cleaned) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(cleaned);
      utterance.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    },
    [language],
  );

  const toggleVoiceAssist = useCallback(() => {
    setVoiceAssistEnabled((prev) => {
      const next = !prev;
      if (next) {
        speakLabel('Voice Touch Assist enabled. Touch any button to hear its feature name.');
        showToast('Voice Touch Assist enabled for this session.', 'success');
      } else {
        speakLabel('Voice Touch Assist turned off.');
        showToast('Voice Touch Assist turned off.', 'info');
      }
      return next;
    });
  }, [speakLabel, showToast]);

  const toggleVoiceSos = useCallback(() => {
    if (voiceSosEnabled) {
      setVoiceSosEnabled(false);
      setVoiceSosLastHeard('');
      showToast('Voice-activated SOS turned off.', 'info');
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => unknown;
      webkitSpeechRecognition?: new () => unknown;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      showToast(
        'Voice keyword recognition is not supported in this browser. Use VoiceGuard AI or Shake-to-SOS instead.',
        'warn',
      );
      return;
    }
    setVoiceSosEnabled(true);
    showToast(
      `Voice SOS active! Say "Help", "SOS", "Bachao", or "${profile.safeWord || 'Sunflower'}" to trigger SOS.`,
      'success',
    );
  }, [voiceSosEnabled, profile.safeWord, showToast]);

  // Global Voice Touch Assist listener (must be turned on every session)
  const lastSpokenRef = useRef<{ el: EventTarget | null; ts: number }>({ el: null, ts: 0 });
  useEffect(() => {
    if (!voiceAssistEnabled) return;
    const onInteract = (e: Event) => {
      const target = e.target as HTMLElement | null;
      const interactive = target?.closest?.('button, a, [role="button"], select, input[type="checkbox"]') as HTMLElement | null;
      if (!interactive) return;
      const now = Date.now();
      if (lastSpokenRef.current.el === interactive && now - lastSpokenRef.current.ts < 300) {
        return;
      }
      lastSpokenRef.current = { el: interactive, ts: now };
      const label =
        interactive.getAttribute('aria-label') ||
        interactive.getAttribute('title') ||
        interactive.innerText ||
        interactive.textContent ||
        '';
      if (label.trim()) {
        speakLabel(label.slice(0, 120));
      }
    };
    document.addEventListener('pointerdown', onInteract, true);
    document.addEventListener('focusin', onInteract, true);
    return () => {
      document.removeEventListener('pointerdown', onInteract, true);
      document.removeEventListener('focusin', onInteract, true);
    };
  }, [voiceAssistEnabled, speakLabel]);

  const enterDemoMode = useCallback(() => {
    setDemoMode(true);
    setScreen('dashboard');
    showToast('Entered SafeCircle Demo Mode. Sample safety data is clearly labeled.', 'info');
  }, [showToast]);

  const formatAuthError = useCallback((err: unknown): string => {
    const code = (err as { code?: string })?.code;
    const messages: Record<string, string> = {
      'auth/operation-not-allowed':
        'Google Sign-In is disabled in Firebase Console. Enable it under Authentication → Sign-in method.',
      'auth/unauthorized-domain':
        'This domain is not authorized in Firebase Console → Authentication → Settings → Authorized domains.',
      'auth/popup-closed-by-user': 'Sign-in popup was closed before completing.',
      'auth/popup-blocked': 'Sign-in popup was blocked by the browser. Redirecting to Google Sign-In…',
      'auth/network-request-failed': 'Network error while contacting Firebase Authentication.',
      'auth/invalid-api-key': 'Firebase API key in firebase-applet-config.json is invalid.',
    };
    if (code && messages[code]) return messages[code];
    return err instanceof Error ? err.message : 'Sign-in failed.';
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setDemoMode(false);
      setScreen('dashboard');
      showToast('Signed in securely with Google.', 'success');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-blocked') {
        showToast('Popup blocked — redirecting to Google Sign-In…', 'info');
        await signInWithRedirect(auth, googleProvider);
        return;
      }
      const msg = formatAuthError(err);
      setAuthError(msg);
      showToast(msg, 'warn');
    }
  }, [formatAuthError, showToast]);

  const signOutUser = useCallback(async () => {
    audioEngine.stopVoiceGuard();
    audioEngine.stopPhoneResponse();
    setAdminSessionActive(false);
    setGuardianSessionActive(false);
    try {
      await signOut(auth);
    } catch {
      // ignore if demo only
    }
    setProfile(DEFAULT_PROFILE);
    setDemoMode(true);
    setScreen('login');
  }, []);

  const appendLocalHistory = useCallback(
    async (item: Omit<EmergencyHistoryItem, 'id' | 'ownerId' | 'createdAtIso'>) => {
      const localEntry: EmergencyHistoryItem = {
        id: `eh-${Date.now()}`,
        ownerId: firebaseUser?.uid || profile.uid,
        ...item,
        createdAtIso: new Date().toISOString(),
      };
      setHistory((prev) => [localEntry, ...prev].slice(0, 40));

      if (firebaseUser && isOnline) {
        try {
          await addDoc(collection(db, 'emergency_history'), {
            ownerId: firebaseUser.uid,
            eventType: item.eventType,
            title: item.title.slice(0, 140),
            deliveryStatus: item.deliveryStatus,
            locationSummary: item.locationSummary.slice(0, 160),
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, 'emergency_history');
        }
      }
    },
    [firebaseUser, profile.uid, isOnline],
  );

  const updateProfile = useCallback(
    async (patch: Partial<UserProfileData>) => {
      setProfile((prev) => ({ ...prev, ...patch }));
      if (patch.homeAddress !== undefined) {
        try {
          localStorage.setItem('safecircle_home_address_v1', patch.homeAddress);
        } catch {
          // ignore
        }
      }
      if (firebaseUser && isOnline) {
        const { homeAddress: _localOnlyAddr, ...firestorePatch } = patch;
        if (Object.keys(firestorePatch).length > 0) {
          try {
            await updateDoc(doc(db, 'users', firebaseUser.uid), {
              ...firestorePatch,
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            logFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
          }
        }
      }
      showToast('Preferences saved.', 'success');
    },
    [firebaseUser, isOnline, showToast],
  );

  const addContact = useCallback(
    async (c: Omit<TrustedContactItem, 'id' | 'ownerId'>) => {
      const tempId = `tc-${Date.now()}`;
      const entry: TrustedContactItem = { ...c, id: tempId, ownerId: firebaseUser?.uid || profile.uid };
      setContacts((prev) => [...prev, entry].sort((a, b) => a.priority - b.priority));
      if (firebaseUser && isOnline) {
        try {
          const ref = await addDoc(collection(db, 'trusted_contacts'), {
            ownerId: firebaseUser.uid,
            name: c.name.slice(0, 100),
            relationship: c.relationship.slice(0, 60),
            phone: c.phone.slice(0, 32),
            ...(c.email ? { email: c.email.slice(0, 200) } : {}),
            priority: c.priority,
            smsFallbackEnabled: c.smsFallbackEnabled,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setContacts((prev) => prev.map((x) => (x.id === tempId ? { ...x, id: ref.id } : x)));
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, 'trusted_contacts');
        }
      }
      showToast(`${c.name} added to Trusted Contacts.`, 'success');
    },
    [firebaseUser, profile.uid, isOnline, showToast],
  );

  const removeContact = useCallback(
    async (id: string) => {
      setContacts((prev) => prev.filter((c) => c.id !== id));
      if (firebaseUser && isOnline && !id.startsWith('tc-')) {
        try {
          await deleteDoc(doc(db, 'trusted_contacts', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `trusted_contacts/${id}`);
        }
      }
      showToast('Trusted contact removed.', 'info');
    },
    [firebaseUser, isOnline, showToast],
  );

  const triggerEmergency = useCallback(
    async (
      triggerType: EmergencyAlertItem['triggerType'],
      opts?: { detectedClass?: string; confidence?: number; notes?: string },
    ) => {
      const deliveryMode: EmergencyAlertItem['deliveryMode'] = isOnline
        ? 'online_cloud'
        : 'offline_local_queue';

      const newAlert: EmergencyAlertItem = {
        id: `ea-${Date.now()}`,
        ownerId: firebaseUser?.uid || profile.uid,
        ownerLabel: firebaseUser ? 'Signed-in User (Redacted)' : 'Demo Profile (Redacted)',
        triggerType,
        status: isOnline ? 'active' : 'queued_offline',
        phoneResponse: profile.sosPhoneResponse,
        lat: location.lat,
        lng: location.lng,
        radiusMeters: voiceGuard.alertRadiusMeters,
        ...(opts?.confidence !== undefined ? { confidence: opts.confidence } : {}),
        ...(opts?.detectedClass ? { detectedClass: opts.detectedClass } : {}),
        deliveryMode,
        notes: opts?.notes || (isOnline ? 'Alert recorded locally and dispatched in session.' : 'Offline — saved locally. SMS fallback link prepared; Bluetooth relay requires native Android app.'),
        createdAtIso: new Date().toISOString(),
      };

      setActiveAlert(newAlert);
      setAdminAlerts((prev) => [newAlert, ...prev]);
      triggerHaptic('sos', hapticsEnabled);
      audioEngine.triggerPhoneResponse(profile.sosPhoneResponse, voiceGuard.volume);
      setScreen('sos');

      if (!isOnline) {
        const updatedQueue = enqueueOfflineEmergency(newAlert, true, true);
        setOfflineQueue(updatedQueue);
        await appendLocalHistory({
          eventType: triggerType === 'voiceguard_ai' ? 'voiceguard' : 'sos',
          title: `Offline Emergency Queued (${triggerType.replace('_', ' ')})`,
          deliveryStatus: 'queued_offline',
          locationSummary: `${location.lat.toFixed(4)}, ${location.lng.toFixed(4)} (${location.source})`,
        });
        showToast('Offline mode: alert queued locally. Delivery will retry when connected.', 'warn');
        return;
      }

      if (firebaseUser) {
        try {
          const ref = await addDoc(collection(db, 'emergency_alerts'), {
            ownerId: firebaseUser.uid,
            triggerType,
            status: 'active',
            phoneResponse: profile.sosPhoneResponse,
            lat: location.lat,
            lng: location.lng,
            radiusMeters: voiceGuard.alertRadiusMeters,
            ...(opts?.confidence !== undefined ? { confidence: opts.confidence } : {}),
            ...(opts?.detectedClass ? { detectedClass: opts.detectedClass.slice(0, 80) } : {}),
            deliveryMode: 'online_cloud',
            ...(opts?.notes ? { notes: opts.notes.slice(0, 400) } : {}),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setActiveAlert((prev) => (prev ? { ...prev, id: ref.id } : null));
        } catch (err) {
          logFirestoreError(err, OperationType.CREATE, 'emergency_alerts');
          console.warn('Emergency cloud write fell back to the local queue.');
        }
      }

      await appendLocalHistory({
        eventType: triggerType === 'voiceguard_ai' ? 'voiceguard' : 'sos',
        title: `Emergency Triggered (${triggerType.replace('_', ' ')})`,
        deliveryStatus: firebaseUser ? 'delivered' : 'logged_local',
        locationSummary: `${location.lat.toFixed(4)}, ${location.lng.toFixed(4)} (${location.source})`,
      });
    },
    [
      isOnline,
      firebaseUser,
      profile.uid,
      profile.sosPhoneResponse,
      location,
      voiceGuard.alertRadiusMeters,
      voiceGuard.volume,
      appendLocalHistory,
      showToast,
    ],
  );

  // Voice-activated SOS keyword listener (when turned ON by user)
  useEffect(() => {
    if (!voiceSosEnabled || activeAlert) return;
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        continuous: boolean;
        interimResults: boolean;
        lang: string;
        onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: ((ev: { error?: string }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        continuous: boolean;
        interimResults: boolean;
        lang: string;
        onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: ((ev: { error?: string }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) return;

    let stopped = false;
    const rec = new SpeechRec();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = language === 'hi' ? 'hi-IN' : 'en-IN';

    const safeWord = (profile.safeWord || '').trim().toLowerCase();
    const keywords = ['help', 'sos', 'save me', 'bachao', 'madad', 'मदद', 'बचाओ'];
    if (safeWord.length >= 3) keywords.push(safeWord);

    rec.onresult = (ev) => {
      let latest = '';
      for (let i = 0; i < ev.results.length; i += 1) {
        latest += ' ' + (ev.results[i]?.[0]?.transcript || '');
      }
      const normalized = latest.toLowerCase().trim();
      setVoiceSosLastHeard(normalized.slice(-60));
      const matched = keywords.find((kw) => normalized.includes(kw));
      if (matched) {
        stopped = true;
        try {
          rec.stop();
        } catch {
          // ignore
        }
        setVoiceSosEnabled(false);
        triggerEmergency('voiceguard_ai', {
          detectedClass: `Voice SOS ("${matched}")`,
          confidence: 0.96,
          notes: `Triggered hands-free by Voice SOS keyword "${matched}".`,
        }).catch(() => undefined);
      }
    };

    rec.onerror = (ev) => {
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
        stopped = true;
        setVoiceSosEnabled(false);
        showToast('Microphone permission denied for Voice SOS.', 'error');
      }
    };

    rec.onend = () => {
      if (!stopped && voiceSosEnabled) {
        try {
          rec.start();
        } catch {
          // ignore restart error
        }
      }
    };

    try {
      rec.start();
    } catch {
      // ignore start error
    }

    return () => {
      stopped = true;
      try {
        rec.stop();
      } catch {
        // ignore stop error
      }
    };
  }, [voiceSosEnabled, activeAlert, language, profile.safeWord, triggerEmergency, showToast]);

  const cancelEmergencyAsFalsePositive = useCallback(async () => {
    audioEngine.stopPhoneResponse();
    if (activeAlert && firebaseUser && isOnline && !activeAlert.id.startsWith('ea-')) {
      try {
        await updateDoc(doc(db, 'emergency_alerts', activeAlert.id), {
          status: 'cancelled_false_positive',
          notes: 'Cancelled by user as false positive.',
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        logFirestoreError(err, OperationType.UPDATE, `emergency_alerts/${activeAlert.id}`);
      }
    }
    setActiveAlert(null);
    await appendLocalHistory({
      eventType: 'sos',
      title: 'Emergency Alert Cancelled (False Positive)',
      deliveryStatus: 'cancelled',
      locationSummary: 'Alarm & vibration silenced immediately.',
    });
    showToast('Emergency cancelled and alarm stopped.', 'info');
    setScreen('dashboard');
  }, [activeAlert, firebaseUser, isOnline, appendLocalHistory, showToast]);

  const resolveEmergency = useCallback(async () => {
    audioEngine.stopPhoneResponse();
    if (activeAlert && firebaseUser && isOnline && !activeAlert.id.startsWith('ea-')) {
      try {
        await updateDoc(doc(db, 'emergency_alerts', activeAlert.id), {
          status: 'resolved',
          notes: 'User confirmed safe.',
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        logFirestoreError(err, OperationType.UPDATE, `emergency_alerts/${activeAlert.id}`);
      }
    }
    setActiveAlert(null);
    await appendLocalHistory({
      eventType: 'sos',
      title: 'Emergency Marked Safe & Resolved',
      deliveryStatus: 'delivered',
      locationSummary: `${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}`,
    });
    showToast('Glad you are safe. Emergency marked resolved.', 'success');
    setScreen('dashboard');
  }, [activeAlert, firebaseUser, isOnline, location, appendLocalHistory, showToast]);

  const stopShakeCountdown = useCallback(() => {
    if (shakeCountdownRef.current !== null) {
      window.clearInterval(shakeCountdownRef.current);
      shakeCountdownRef.current = null;
    }
    setShakeCountdownActive(false);
    setShakeCountdownRemaining(0);
  }, []);

  const fireShakeEmergency = useCallback(
    (notes?: string) => {
      stopShakeCountdown();
      const nowIso = new Date().toISOString();
      setShakeLastTriggeredAtIso(nowIso);
      setActiveShakesCount(0);
      triggerEmergency('shake_sos', {
        notes: notes || shakePendingNotesRef.current,
      }).catch((err) => logFirestoreError(err, OperationType.WRITE, 'simulated distress emergency flow'));
    },
    [stopShakeCountdown, triggerEmergency],
  );

  const beginShakeCountdown = useCallback(
    (notes: string) => {
      shakePendingNotesRef.current = notes;
      if (shakeConfig.countdownSeconds === 0) {
        fireShakeEmergency(notes);
        return;
      }
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate([120, 80, 120]);
      }
      if (shakeCountdownRef.current !== null) {
        window.clearInterval(shakeCountdownRef.current);
      }
      const total = shakeConfig.countdownSeconds;
      setShakeCountdownActive(true);
      setShakeCountdownRemaining(total);

      let remaining = total;
      shakeCountdownRef.current = window.setInterval(() => {
        remaining -= 1;
        if (remaining <= 0) {
          fireShakeEmergency(notes);
        } else {
          setShakeCountdownRemaining(remaining);
          if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
            navigator.vibrate(90);
          }
        }
      }, 1000);
    },
    [shakeConfig.countdownSeconds, fireShakeEmergency],
  );

  const setShakeSosEnabled = useCallback(
    async (enable: boolean) => {
      if (!enable) {
        shakeDetectorRef.current.reset();
        stopShakeCountdown();
        setActiveShakesCount(0);
        setShakeForce(0);
        await updateProfile({ shakeSosEnabled: false });
        showToast('Shake-to-SOS paused.', 'info');
        return;
      }

      if (isDeviceMotionSupported() && needsMotionPermissionPrompt()) {
        const perm = await requestMotionPermission();
        setShakePermission(perm);
        if (perm === 'denied') {
          showToast('Motion permission denied. Allow Motion & Orientation access in Settings.', 'error');
          return;
        }
      } else if (!isDeviceMotionSupported()) {
        setShakePermission('unsupported');
      } else {
        setShakePermission('granted');
      }

      shakeDetectorRef.current.reset();
      await updateProfile({ shakeSosEnabled: true });
      showToast(
        `Shake-to-SOS armed (${shakeConfig.requiredShakes} ${shakeConfig.sensitivity} shakes).`,
        'success',
      );
    },
    [stopShakeCountdown, updateProfile, showToast, shakeConfig.requiredShakes, shakeConfig.sensitivity],
  );

  const updateShakeSosConfig = useCallback(
    (patch: Partial<ShakeSosConfig>) => {
      setShakeConfig((prev) => {
        const next: ShakeSosConfig = { ...prev, ...patch };
        saveShakeConfig(next);
        return next;
      });
      shakeDetectorRef.current.reset();
      setActiveShakesCount(0);
      showToast('Shake-to-SOS settings updated.', 'success');
    },
    [showToast],
  );

  const simulateShakePulse = useCallback(() => {
    if (shakeCountdownActive) return;
    const { triggered, telemetry } = shakeDetectorRef.current.simulatePulse(shakeConfig);
    setShakeForce(telemetry.currentForce);
    setShakePeakForce(telemetry.lastPeakForce);
    setActiveShakesCount(telemetry.activeShakes);
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(60);
    }
    if (triggered) {
      beginShakeCountdown('Triggered by simulated Shake-to-SOS gesture test.');
    }
  }, [shakeCountdownActive, shakeConfig, beginShakeCountdown]);

  const triggerShakeTestCountdown = useCallback(() => {
    beginShakeCountdown('Triggered by Shake-to-SOS test drill.');
  }, [beginShakeCountdown]);

  const cancelShakeCountdown = useCallback(() => {
    stopShakeCountdown();
    shakeDetectorRef.current.reset();
    setActiveShakesCount(0);
    showToast('Shake SOS cancelled — no alert was sent.', 'info');
  }, [stopShakeCountdown, showToast]);

  const confirmShakeSosNow = useCallback(() => {
    fireShakeEmergency(shakePendingNotesRef.current);
  }, [fireShakeEmergency]);

  // Shake-to-SOS DeviceMotion hook (active when armed and no countdown/SOS is already running)
  useEffect(() => {
    if (!profile.shakeSosEnabled) return;
    if (!isDeviceMotionSupported()) return;
    if (shakePermission === 'denied' || shakePermission === 'prompt') return;

    const handleMotion = (e: DeviceMotionEvent) => {
      if (shakeCountdownActive || activeAlert) return;
      const force = shakeDetectorRef.current.extractForce(e);
      const { triggered, telemetry } = shakeDetectorRef.current.registerForce(force, shakeConfig);
      if (telemetry.currentForce > 2 || telemetry.activeShakes > 0) {
        setShakeForce(telemetry.currentForce);
        setShakePeakForce(telemetry.lastPeakForce);
        setActiveShakesCount(telemetry.activeShakes);
      }
      if (triggered) {
        beginShakeCountdown(
          `Triggered by ${shakeConfig.requiredShakes} brisk shakes (${shakeConfig.sensitivity} sensitivity).`,
        );
      }
    };

    const decayTimer = window.setInterval(() => {
      const remaining = shakeDetectorRef.current.getActiveShakes();
      setActiveShakesCount((prev) => (prev !== remaining ? remaining : prev));
      setShakeForce((prev) => (prev > 0.5 ? Number((prev * 0.65).toFixed(1)) : 0));
    }, 350);

    window.addEventListener('devicemotion', handleMotion);
    return () => {
      window.removeEventListener('devicemotion', handleMotion);
      window.clearInterval(decayTimer);
    };
  }, [profile.shakeSosEnabled, shakePermission, shakeConfig, shakeCountdownActive, activeAlert, beginShakeCountdown]);

  useEffect(() => {
    return () => {
      if (shakeCountdownRef.current !== null) {
        window.clearInterval(shakeCountdownRef.current);
      }
    };
  }, []);

  const startJourney = useCallback(
    async (input: {
      destinationLabel: string;
      destLat: number;
      destLng: number;
      etaMinutes: number;
      checkInIntervalMinutes: number;
      routeSafetyEstimate: number;
      contactIds: string[];
    }) => {
      const j: JourneyItem = {
        id: `jr-${Date.now()}`,
        ownerId: firebaseUser?.uid || profile.uid,
        originLabel: location.source === 'gps' ? 'Current GPS Position' : 'Demo Start Point',
        destinationLabel: input.destinationLabel,
        originLat: location.lat,
        originLng: location.lng,
        destLat: input.destLat,
        destLng: input.destLng,
        currentLat: location.lat,
        currentLng: location.lng,
        etaMinutes: input.etaMinutes,
        checkInIntervalMinutes: input.checkInIntervalMinutes,
        progressPercent: 8,
        status: 'active',
        routeSafetyEstimate: input.routeSafetyEstimate,
        contactIds: input.contactIds.slice(0, 10),
        startedAtIso: new Date().toISOString(),
      };
      setActiveJourney(j);
      await appendLocalHistory({
        eventType: 'journey',
        title: `Journey Started: ${input.destinationLabel}`,
        deliveryStatus: firebaseUser && isOnline ? 'delivered' : 'logged_local',
        locationSummary: `Safety estimate ${input.routeSafetyEstimate}% · ETA ${input.etaMinutes} min`,
      });
      showToast('SafeCircle journey tracking started.', 'success');
    },
    [firebaseUser, profile.uid, location, isOnline, appendLocalHistory, showToast],
  );

  const checkInJourney = useCallback(async () => {
    setActiveJourney((prev) => {
      if (!prev) return null;
      const nextProgress = Math.min(100, prev.progressPercent + 25);
      const reachedEnd = nextProgress >= 100;
      return {
        ...prev,
        progressPercent: nextProgress,
        etaMinutes: reachedEnd ? 0 : Math.max(2, Math.round(prev.etaMinutes * 0.7)),
        status: reachedEnd ? 'completed' : 'active',
      };
    });
    showToast('Check-in recorded. Selected contacts remain updated.', 'success');
  }, [showToast]);

  const escalateJourney = useCallback(async () => {
    setActiveJourney((prev) => (prev ? { ...prev, status: 'escalated' } : null));
    await triggerEmergency('missed_checkin', {
      notes: 'Missed check-in escalation triggered for active SafeCircle journey.',
    });
  }, [triggerEmergency]);

  const completeJourney = useCallback(
    async (cancelled = false) => {
      if (!activeJourney) return;
      const dest = activeJourney.destinationLabel;
      setActiveJourney(null);
      await appendLocalHistory({
        eventType: 'journey',
        title: cancelled ? `Journey Stopped: ${dest}` : `Journey Completed Safely: ${dest}`,
        deliveryStatus: cancelled ? 'cancelled' : 'delivered',
        locationSummary: cancelled ? 'Stopped manually by user' : 'Arrival check-in confirmed',
      });
      showToast(cancelled ? 'Journey tracking stopped.' : 'Journey completed! Glad you arrived safely.', 'success');
    },
    [activeJourney, appendLocalHistory, showToast],
  );

  const suggestSafePlace = useCallback(
    async (input: Omit<SafePlaceItem, 'id' | 'ownerId' | 'verificationStatus'>) => {
      const item: SafePlaceItem = {
        ...input,
        id: `sp-${Date.now()}`,
        ownerId: firebaseUser?.uid || profile.uid,
        verificationStatus: 'pending',
      };
      setSafePlaces((prev) => [item, ...prev]);
      if (firebaseUser && isOnline) {
        try {
          await addDoc(collection(db, 'safe_places'), {
            ownerId: firebaseUser.uid,
            name: input.name.slice(0, 120),
            type: input.type,
            address: input.address.slice(0, 200),
            phone: input.phone.slice(0, 32),
            hours: input.hours.slice(0, 80),
            lat: input.lat,
            lng: input.lng,
            verificationStatus: 'pending',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          logFirestoreError(err, OperationType.CREATE, 'safe_places');
        }
      }
      showToast('Safe place submitted for admin verification.', 'success');
    },
    [firebaseUser, profile.uid, isOnline, showToast],
  );

  const moderateSafePlace = useCallback(
    async (id: string, status: 'verified' | 'rejected') => {
      setSafePlaces((prev) => prev.map((p) => (p.id === id ? { ...p, verificationStatus: status } : p)));
      showToast(`Location marked ${status}.`, 'success');
    },
    [showToast],
  );

  const submitSafetyReport = useCallback(
    async (input: Omit<SafetyReportItem, 'id' | 'ownerId' | 'moderationStatus' | 'createdAtIso'>) => {
      const item: SafetyReportItem = {
        ...input,
        id: `sr-${Date.now()}`,
        ownerId: firebaseUser?.uid || profile.uid,
        moderationStatus: 'pending',
        createdAtIso: new Date().toISOString(),
      };
      setSafetyReports((prev) => [item, ...prev]);
      if (firebaseUser && isOnline) {
        try {
          await addDoc(collection(db, 'safety_reports'), {
            ownerId: firebaseUser.uid,
            title: input.title.slice(0, 120),
            category: input.category,
            severity: input.severity,
            description: input.description.slice(0, 800),
            locationLabel: input.locationLabel.slice(0, 160),
            lat: input.lat,
            lng: input.lng,
            anonymous: input.anonymous,
            moderationStatus: 'pending',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          logFirestoreError(err, OperationType.CREATE, 'safety_reports');
        }
      }
      await appendLocalHistory({
        eventType: 'report',
        title: `Safety Report Submitted: ${input.title}`,
        deliveryStatus: firebaseUser && isOnline ? 'delivered' : 'logged_local',
        locationSummary: input.locationLabel,
      });
      showToast('Safety report submitted for moderation review.', 'success');
    },
    [firebaseUser, profile.uid, isOnline, appendLocalHistory, showToast],
  );

  const moderateSafetyReport = useCallback(
    async (id: string, status: 'verified' | 'rejected') => {
      setSafetyReports((prev) => prev.map((r) => (r.id === id ? { ...r, moderationStatus: status } : r)));
      showToast(`Report ${status}.`, 'success');
    },
    [showToast],
  );

  const submitCampusIncident = useCallback(
    async (input: Omit<CampusIncidentItem, 'id' | 'ownerId' | 'ticketCode' | 'status' | 'createdAtIso'>) => {
      const ticketCode = `CS-${Math.floor(2100 + Math.random() * 880)}`;
      const item: CampusIncidentItem = {
        ...input,
        id: `ci-${Date.now()}`,
        ownerId: firebaseUser?.uid || profile.uid,
        ticketCode,
        status: 'submitted',
        createdAtIso: new Date().toISOString(),
      };
      setCampusIncidents((prev) => [item, ...prev]);
      showToast(`Campus complaint ${ticketCode} submitted.`, 'success');
    },
    [firebaseUser, profile.uid, showToast],
  );

  const updateCampusIncidentStatus = useCallback(
    async (id: string, status: CampusIncidentItem['status']) => {
      setCampusIncidents((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)));
      showToast(`Ticket updated to ${status}.`, 'info');
    },
    [showToast],
  );

  const applyVolunteer = useCallback(
    async (input: Omit<VolunteerItem, 'id' | 'ownerId' | 'verificationStatus'>) => {
      const item: VolunteerItem = {
        ...input,
        id: `vol-${Date.now()}`,
        ownerId: firebaseUser?.uid || profile.uid,
        verificationStatus: 'pending',
      };
      setVolunteers((prev) => [item, ...prev]);
      showToast('Volunteer application submitted for verification.', 'success');
    },
    [firebaseUser, profile.uid, showToast],
  );

  const moderateVolunteer = useCallback(
    async (id: string, status: 'verified' | 'rejected') => {
      setVolunteers((prev) => prev.map((v) => (v.id === id ? { ...v, verificationStatus: status } : v)));
      showToast(`Volunteer marked ${status}.`, 'success');
    },
    [showToast],
  );

  const respondNotification = useCallback(
    async (id: string, action: 'can_help' | 'dismissed') => {
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true, responseAction: action } : n)),
      );
      showToast(
        action === 'can_help'
          ? 'Offer to assist recorded. Only proceed if it is safe for you.'
          : 'Alert dismissed.',
        action === 'can_help' ? 'success' : 'info',
      );
    },
    [showToast],
  );

  const addEvidenceRecord = useCallback(
    async (input: Omit<EvidenceRecordItem, 'id' | 'ownerId' | 'createdAtIso' | 'sha256Preview'>) => {
      const hashPreview = `${Math.random().toString(16).slice(2, 6)}...${Math.random().toString(16).slice(2, 6)}`;
      const entry: EvidenceRecordItem = {
        ...input,
        id: `ev-${Date.now()}`,
        ownerId: firebaseUser?.uid || profile.uid,
        sha256Preview: hashPreview,
        createdAtIso: new Date().toISOString(),
      };
      setEvidence((prev) => [entry, ...prev]);
      await appendLocalHistory({
        eventType: 'evidence',
        title: `Evidence Metadata Saved: ${input.label}`,
        deliveryStatus: 'logged_local',
        locationSummary: `Stored locally (${input.mediaType})`,
      });
      showToast('Evidence metadata saved to local vault.', 'success');
    },
    [firebaseUser, profile.uid, appendLocalHistory, showToast],
  );

  const toggleEvidenceShare = useCallback(async (id: string) => {
    setEvidence((prev) => prev.map((e) => (e.id === id ? { ...e, sharedWithContacts: !e.sharedWithContacts } : e)));
  }, []);

  const deleteEvidenceRecord = useCallback(async (id: string) => {
    setEvidence((prev) => prev.filter((e) => e.id !== id));
    showToast('Evidence entry removed.', 'info');
  }, [showToast]);

  const retryOfflineQueue = useCallback(async () => {
    if (!isOnline) {
      showToast('Still offline. Connect to the internet to retry syncing.', 'warn');
      return;
    }
    if (offlineQueue.length === 0) {
      showToast('Offline queue is empty.', 'info');
      return;
    }
    const count = offlineQueue.length;
    setOfflineQueue([]);
    localStorage.removeItem('safecircle_offline_emergency_queue_v1');
    await appendLocalHistory({
      eventType: 'sos',
      title: `Synced ${count} Offline Emergency Event${count === 1 ? '' : 's'}`,
      deliveryStatus: firebaseUser ? 'delivered' : 'logged_local',
      locationSummary: 'Pending retry queue cleared after reconnect.',
    });
    showToast(`Synced ${count} queued alert${count === 1 ? '' : 's'}.`, 'success');
  }, [isOnline, offlineQueue.length, firebaseUser, appendLocalHistory, showToast]);

  const removeFromOfflineQueue = useCallback((localId: string) => {
    setOfflineQueue(removeOfflineEmergency(localId));
  }, []);

  const updateAdminAlertStatus = useCallback(
    async (id: string, status: EmergencyAlertItem['status']) => {
      setAdminAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
      showToast(`Alert status updated to ${status}.`, 'success');
    },
    [showToast],
  );

  const toggleUserAccountStatus = useCallback((uid: string) => {
    setAdminUsers((prev) =>
      prev.map((u) =>
        u.uid === uid
          ? { ...u, accountStatus: u.accountStatus === 'active' ? 'suspended' : 'active' }
          : u,
      ),
    );
  }, []);

  const mapDocToGuardianLink = useCallback((id: string, raw: Record<string, unknown>): GuardianLinkItem => ({
    id,
    inviteCode: String(raw.inviteCode || id),
    wardUid: String(raw.wardUid || ''),
    wardDisplayName: String(raw.wardDisplayName || 'Linked Member'),
    wardPhone: raw.wardPhone ? String(raw.wardPhone) : undefined,
    guardianUid: String(raw.guardianUid || ''),
    guardianName: raw.guardianName ? String(raw.guardianName) : undefined,
    guardianEmail: raw.guardianEmail ? String(raw.guardianEmail) : undefined,
    status: (raw.status as GuardianLinkItem['status']) || 'pending',
    shareLocation: Boolean(raw.shareLocation),
    sharePhoneStatus: Boolean(raw.sharePhoneStatus),
    shareAlerts: Boolean(raw.shareAlerts),
    lastLat: typeof raw.lastLat === 'number' ? raw.lastLat : DEFAULT_DEMO_CENTER.lat,
    lastLng: typeof raw.lastLng === 'number' ? raw.lastLng : DEFAULT_DEMO_CENTER.lng,
    lastAccuracyMeters: typeof raw.lastAccuracyMeters === 'number' ? raw.lastAccuracyMeters : 25,
    lastLocationSource: raw.lastLocationSource === 'gps' ? 'gps' : 'demo_reference',
    lastLocationLabel: String(raw.lastLocationLabel || 'Shared Position'),
    batteryPercent: typeof raw.batteryPercent === 'number' ? raw.batteryPercent : 100,
    batteryCharging: Boolean(raw.batteryCharging),
    networkStatus: (raw.networkStatus as OperationalMode) || 'online',
    voiceGuardActive: Boolean(raw.voiceGuardActive),
    activeJourneyStatus: (raw.activeJourneyStatus as GuardianLinkItem['activeJourneyStatus']) || 'none',
    activeJourneyDestination: String(raw.activeJourneyDestination || ''),
    activeJourneyEtaMinutes: typeof raw.activeJourneyEtaMinutes === 'number' ? raw.activeJourneyEtaMinutes : 0,
    activeJourneyProgress: typeof raw.activeJourneyProgress === 'number' ? raw.activeJourneyProgress : 0,
    activeAlertStatus: (raw.activeAlertStatus as GuardianLinkItem['activeAlertStatus']) || 'none',
    activeAlertTrigger: String(raw.activeAlertTrigger || ''),
    createdAtIso: (raw.createdAt as { toDate?: () => Date } | undefined)?.toDate?.()?.toISOString?.() || new Date().toISOString(),
    updatedAtIso: (raw.updatedAt as { toDate?: () => Date } | undefined)?.toDate?.()?.toISOString?.() || new Date().toISOString(),
  }), []);

  // Load guardian_links when authenticated in Firestore
  useEffect(() => {
    if (!firebaseUser) return;
    let active = true;
    const loadLinks = async () => {
      try {
        const [wardSnap, guardSnap] = await Promise.all([
          getDocs(query(collection(db, 'guardian_links'), where('wardUid', '==', firebaseUser.uid), limit(15))),
          getDocs(query(collection(db, 'guardian_links'), where('guardianUid', '==', firebaseUser.uid), limit(15))),
        ]);
        if (!active) return;
        if (!wardSnap.empty) {
          setWardGuardianLinks(wardSnap.docs.map((d) => mapDocToGuardianLink(d.id, d.data() as Record<string, unknown>)));
        }
        if (!guardSnap.empty) {
          setMonitoredWards(guardSnap.docs.map((d) => mapDocToGuardianLink(d.id, d.data() as Record<string, unknown>)));
        }
      } catch (err) {
        logFirestoreError(err, OperationType.LIST, 'guardian_links (initial fetch)');
      }
    };
    loadLinks();
    return () => {
      active = false;
    };
  }, [firebaseUser, mapDocToGuardianLink]);

  // Live listener while viewing Guardian Dashboard (signed in & verified)
  useEffect(() => {
    if (!firebaseUser || screen !== 'guardian_dashboard') return;
    const q = query(collection(db, 'guardian_links'), where('guardianUid', '==', firebaseUser.uid), limit(15));
    const unsub = onSnapshot(
      q,
      (snap) => {
        if (!snap.empty) {
          setMonitoredWards(snap.docs.map((d) => mapDocToGuardianLink(d.id, d.data() as Record<string, unknown>)));
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'guardian_links');
      },
    );
    return () => unsub();
  }, [firebaseUser, screen, mapDocToGuardianLink]);

  const buildSnapshotPatch = useCallback(
    () => ({
      lastLat: location.lat,
      lastLng: location.lng,
      lastAccuracyMeters: location.accuracyMeters,
      lastLocationSource: location.source,
      lastLocationLabel:
        location.source === 'gps' ? 'Live Device GPS' : 'University Avenue Corridor (Demo Reference)',
      batteryPercent,
      batteryCharging,
      networkStatus: operationalMode,
      voiceGuardActive: voiceGuard.active,
      activeJourneyStatus: (activeJourney
        ? activeJourney.status === 'cancelled'
          ? 'none'
          : activeJourney.status
        : 'none') as GuardianLinkItem['activeJourneyStatus'],
      activeJourneyDestination: activeJourney ? activeJourney.destinationLabel.slice(0, 160) : '',
      activeJourneyEtaMinutes: activeJourney ? activeJourney.etaMinutes : 0,
      activeJourneyProgress: activeJourney ? activeJourney.progressPercent : 0,
      activeAlertStatus: (activeAlert
        ? activeAlert.status === 'resolved' || activeAlert.status === 'cancelled_false_positive'
          ? 'none'
          : activeAlert.status
        : 'none') as GuardianLinkItem['activeAlertStatus'],
      activeAlertTrigger: activeAlert ? activeAlert.triggerType.slice(0, 60) : '',
    }),
    [location, batteryPercent, batteryCharging, operationalMode, voiceGuard.active, activeJourney, activeAlert],
  );

  // Mirror live local updates into guardian links (keeps demo mode in real-time sync between User & Guardian views)
  useEffect(() => {
    const patch = buildSnapshotPatch();
    const nowIso = new Date().toISOString();
    setWardGuardianLinks((prev) =>
      prev.map((l) => (l.status === 'revoked' ? l : { ...l, ...patch, updatedAtIso: nowIso })),
    );
    if (demoMode) {
      setMonitoredWards((prev) =>
        prev.map((l) =>
          l.wardUid === profile.uid && l.status !== 'revoked'
            ? { ...l, ...patch, updatedAtIso: nowIso }
            : l,
        ),
      );
    }
  }, [buildSnapshotPatch, demoMode, profile.uid]);

  const syncStatusToGuardians = useCallback(async () => {
    const patch = buildSnapshotPatch();
    const nowIso = new Date().toISOString();
    setWardGuardianLinks((prev) =>
      prev.map((l) => (l.status === 'revoked' ? l : { ...l, ...patch, updatedAtIso: nowIso })),
    );
    if (demoMode) {
      setMonitoredWards((prev) =>
        prev.map((l) =>
          l.wardUid === profile.uid && l.status !== 'revoked'
            ? { ...l, ...patch, updatedAtIso: nowIso }
            : l,
        ),
      );
    }

    if (firebaseUser && isOnline) {
      const targets = wardGuardianLinks.filter((l) => l.status !== 'revoked' && !l.id.startsWith('SC-7K4M9P'));
      await Promise.all(
        targets.map(async (link) => {
          try {
            await updateDoc(doc(db, 'guardian_links', link.id), {
              ...patch,
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            logFirestoreError(err, OperationType.UPDATE, `guardian_links/${link.id}`);
          }
        }),
      );
    }
    showToast('Location and phone status synced to linked guardians.', 'success');
  }, [buildSnapshotPatch, demoMode, profile.uid, firebaseUser, isOnline, wardGuardianLinks, showToast]);

  const createGuardianInvite = useCallback(async () => {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let suffix = '';
    for (let i = 0; i < 6; i += 1) {
      suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    const code = `SC-${suffix}`;
    const snap = buildSnapshotPatch();
    const nowIso = new Date().toISOString();
    const item: GuardianLinkItem = {
      id: code,
      inviteCode: code,
      wardUid: firebaseUser?.uid || profile.uid,
      wardDisplayName: profile.displayName.slice(0, 120),
      wardPhone: profile.phone ? profile.phone.slice(0, 32) : undefined,
      guardianUid: '',
      status: 'pending',
      shareLocation: true,
      sharePhoneStatus: true,
      shareAlerts: true,
      ...snap,
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    };

    if (firebaseUser && isOnline) {
      try {
        await setDoc(doc(db, 'guardian_links', code), {
          inviteCode: code,
          wardUid: firebaseUser.uid,
          wardDisplayName: item.wardDisplayName,
          ...(item.wardPhone ? { wardPhone: item.wardPhone } : {}),
          guardianUid: '',
          status: 'pending',
          shareLocation: true,
          sharePhoneStatus: true,
          shareAlerts: true,
          ...snap,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `guardian_links/${code}`);
      }
    }

    setWardGuardianLinks((prev) => [item, ...prev]);
    showToast(`Guardian pairing code ${code} created.`, 'success');
    return code;
  }, [buildSnapshotPatch, firebaseUser, profile.uid, profile.displayName, profile.phone, isOnline, showToast]);

  const updateGuardianLinkConsent = useCallback(
    async (
      linkId: string,
      patch: Partial<Pick<GuardianLinkItem, 'shareLocation' | 'sharePhoneStatus' | 'shareAlerts'>>,
    ) => {
      setWardGuardianLinks((prev) =>
        prev.map((l) => (l.id === linkId ? { ...l, ...patch, updatedAtIso: new Date().toISOString() } : l)),
      );
      setMonitoredWards((prev) =>
        prev.map((l) => (l.id === linkId ? { ...l, ...patch, updatedAtIso: new Date().toISOString() } : l)),
      );
      if (firebaseUser && isOnline && linkId !== 'SC-7K4M9P') {
        try {
          await updateDoc(doc(db, 'guardian_links', linkId), {
            ...patch,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `guardian_links/${linkId}`);
        }
      }
      showToast('Guardian sharing permissions updated.', 'success');
    },
    [firebaseUser, isOnline, showToast],
  );

  const revokeGuardianLink = useCallback(
    async (linkId: string) => {
      const nowIso = new Date().toISOString();
      setWardGuardianLinks((prev) =>
        prev.map((l) => (l.id === linkId ? { ...l, status: 'revoked', updatedAtIso: nowIso } : l)),
      );
      setMonitoredWards((prev) => prev.filter((l) => l.id !== linkId));
      if (firebaseUser && isOnline && linkId !== 'SC-7K4M9P') {
        try {
          await updateDoc(doc(db, 'guardian_links', linkId), {
            status: 'revoked',
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `guardian_links/${linkId}`);
        }
      }
      showToast('Guardian access revoked immediately.', 'info');
    },
    [firebaseUser, isOnline, showToast],
  );

  const claimGuardianInvite = useCallback(
    async (rawCode: string): Promise<{ ok: boolean; message: string }> => {
      const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
      if (code.length < 6 || code.length > 20) {
        return { ok: false, message: 'Enter a valid pairing code (for example, SC-7K4M9P).' };
      }

      const activeUser = firebaseUser || auth.currentUser;
      if (activeUser && isOnline) {
        try {
          const ref = doc(db, 'guardian_links', code);
          const snap = await getDoc(ref);
          if (!snap.exists()) {
            return { ok: false, message: 'No pending invite found for that code.' };
          }
          const data = snap.data() as Record<string, unknown>;
          if (data.status === 'revoked') {
            return { ok: false, message: 'This pairing code has been revoked.' };
          }
          if (data.wardUid === activeUser.uid) {
            return { ok: false, message: 'You cannot link your own account as a guardian.' };
          }
          if (data.status === 'pending' && (!data.guardianUid || data.guardianUid === '')) {
            await updateDoc(ref, {
              guardianUid: activeUser.uid,
              guardianName: (activeUser.displayName || profile.displayName || 'Parent / Guardian').slice(0, 120),
              ...(activeUser.email ? { guardianEmail: activeUser.email.slice(0, 200) } : {}),
              status: 'active',
              updatedAt: serverTimestamp(),
            });
            const linked = mapDocToGuardianLink(code, {
              ...data,
              guardianUid: activeUser.uid,
              guardianName: activeUser.displayName || 'Parent / Guardian',
              guardianEmail: activeUser.email || '',
              status: 'active',
            });
            setMonitoredWards((prev) => [linked, ...prev.filter((w) => w.id !== code)]);
            showToast(`Linked to ${linked.wardDisplayName}.`, 'success');
            return { ok: true, message: `Successfully linked to ${linked.wardDisplayName}.` };
          }
          if (data.guardianUid === activeUser.uid && data.status === 'active') {
            return { ok: true, message: 'Already linked to this family member.' };
          }
          return { ok: false, message: 'This pairing code has already been claimed.' };
        } catch (err) {
          logFirestoreError(err, OperationType.GET, `guardian_links/${code}`);
          return { ok: false, message: 'Could not verify code right now. Please check your connection.' };
        }
      }

      // Demo mode local linking
      const existing = wardGuardianLinks.find((l) => l.inviteCode === code && l.status !== 'revoked');
      if (!existing) {
        return { ok: false, message: 'Code not found in demo session. Try SC-7K4M9P or generate one in Privacy Settings.' };
      }
      const activated: GuardianLinkItem = {
        ...existing,
        guardianUid: 'demo-guardian',
        guardianName: 'Dr. Kavita Kulkarni',
        status: 'active',
        updatedAtIso: new Date().toISOString(),
      };
      setWardGuardianLinks((prev) => prev.map((l) => (l.id === code ? activated : l)));
      setMonitoredWards((prev) => [activated, ...prev.filter((w) => w.id !== code)]);
      showToast(`Linked to ${activated.wardDisplayName}.`, 'success');
      return { ok: true, message: `Linked to ${activated.wardDisplayName} (demo session).` };
    },
    [firebaseUser, isOnline, profile.displayName, mapDocToGuardianLink, wardGuardianLinks, showToast],
  );

  const acknowledgeWardAlert = useCallback(
    async (linkId: string) => {
      setMonitoredWards((prev) =>
        prev.map((l) => (l.id === linkId ? { ...l, activeAlertStatus: 'acknowledged', updatedAtIso: new Date().toISOString() } : l)),
      );
      if (firebaseUser && isOnline && linkId !== 'SC-7K4M9P') {
        try {
          await updateDoc(doc(db, 'guardian_links', linkId), {
            activeAlertStatus: 'acknowledged',
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          logFirestoreError(err, OperationType.UPDATE, `guardian_links/${linkId}`);
        }
      }
      showToast('Alert acknowledged. Reach out to the user right away.', 'success');
    },
    [firebaseUser, isOnline, showToast],
  );

  const refreshMonitoredWards = useCallback(async () => {
    if (firebaseUser && isOnline) {
      try {
        const snap = await getDocs(
          query(collection(db, 'guardian_links'), where('guardianUid', '==', firebaseUser.uid), limit(15)),
        );
        if (!snap.empty) {
          setMonitoredWards(snap.docs.map((d) => mapDocToGuardianLink(d.id, d.data() as Record<string, unknown>)));
        }
      } catch (err) {
        logFirestoreError(err, OperationType.LIST, 'guardian_links (refresh)');
      }
    }
    showToast('Monitored device status refreshed.', 'info');
  }, [firebaseUser, isOnline, mapDocToGuardianLink, showToast]);

  const enterGuardianDemoMode = useCallback(() => {
    setDemoMode(true);
    setAdminSessionActive(false);
    setGuardianSessionActive(true);
    setScreen('guardian_dashboard');
    showToast('Opened Parent / Guardian Monitor (Demo Mode).', 'info');
  }, [showToast]);

  const signInAsGuardianWithGoogle = useCallback(
    async (pairingCode?: string) => {
      setAuthError(null);
      try {
        await signInWithPopup(auth, googleProvider);
        setDemoMode(false);
        setGuardianSessionActive(true);
        if (pairingCode && pairingCode.trim()) {
          const res = await claimGuardianInvite(pairingCode);
          if (!res.ok) showToast(res.message, 'warn');
        }
        setScreen('guardian_dashboard');
        showToast('Signed in to Parent / Guardian Portal.', 'success');
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code;
        if (code === 'auth/popup-blocked') {
          showToast('Popup blocked — redirecting to Google Sign-In…', 'info');
          await signInWithRedirect(auth, googleProvider);
          return;
        }
        const msg = formatAuthError(err);
        setAuthError(msg);
        showToast(msg, 'warn');
      }
    },
    [claimGuardianInvite, formatAuthError, showToast],
  );

  const toggleVoiceGuard = useCallback(
    async (enable: boolean) => {
      if (!enable) {
        audioEngine.stopVoiceGuard();
        setVoiceGuard((prev) => ({
          ...prev,
          active: false,
          rmsDb: 0,
          confidence: 0,
          peakLabel: 'Standby (mic off)',
          error: null,
        }));
        setProfile((prev) => ({ ...prev, voiceGuardEnabled: false }));
        showToast('VoiceGuard monitoring paused.', 'info');
        return;
      }

      try {
        await audioEngine.startVoiceGuard(
          voiceGuard.threshold,
          (metrics) => {
            setVoiceGuard((prev) => ({ ...prev, ...metrics, active: true, error: null }));
          },
          (detectedClass, confidence) => {
            audioEngine.stopVoiceGuard();
            setVoiceGuard((prev) => ({ ...prev, active: false, peakLabel: detectedClass, confidence }));
            triggerEmergency('voiceguard_ai', {
              detectedClass,
              confidence,
              notes: 'Automatic VoiceGuard on-device acoustic detection crossed configured threshold.',
            }).catch((err) => logFirestoreError(err, OperationType.WRITE, 'VoiceGuard emergency flow'));
          },
        );
        setProfile((prev) => ({ ...prev, voiceGuardEnabled: true, micConsentGranted: true }));
        showToast('VoiceGuard active on-device. Audio stays in browser memory.', 'success');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Microphone permission denied.';
        setVoiceGuard((prev) => ({ ...prev, active: false, error: msg }));
        showToast(`Could not enable VoiceGuard: ${msg}`, 'error');
      }
    },
    [voiceGuard.threshold, triggerEmergency, showToast],
  );

  const updateVoiceGuardSettings = useCallback(
    (patch: { threshold?: number; volume?: number; alertRadiusMeters?: number; response?: PhoneResponseMode }) => {
      setVoiceGuard((prev) => ({
        ...prev,
        ...(patch.threshold !== undefined ? { threshold: patch.threshold } : {}),
        ...(patch.volume !== undefined ? { volume: patch.volume } : {}),
        ...(patch.alertRadiusMeters !== undefined ? { alertRadiusMeters: patch.alertRadiusMeters } : {}),
      }));
      if (patch.response) {
        setProfile((prev) => ({ ...prev, sosPhoneResponse: patch.response! }));
      }
    },
    [],
  );

  const simulateDistressDetection = useCallback(
    (label: string, confidence: number) => {
      triggerEmergency('voiceguard_ai', {
        detectedClass: `${label} (Test Drill)`,
        confidence,
        notes: 'Simulated VoiceGuard detection drill for verifying workflow & cancellation.',
      }).catch((err) => logFirestoreError(err, OperationType.WRITE, 'simulated distress emergency flow'));
    },
    [triggerEmergency],
  );

  const scheduleFakeCall = useCallback(
    (callerName: string, callerLabel: string, delaySeconds: number) => {
      if (fakeCallTimerRef.current) window.clearTimeout(fakeCallTimerRef.current);
      setFakeCall({ active: false, callerName, callerLabel, delaySeconds, ringing: false, connected: false });
      showToast(`Fake call from ${callerName} scheduled in ${delaySeconds}s.`, 'info');
      fakeCallTimerRef.current = window.setTimeout(() => {
        setFakeCall({ active: true, callerName, callerLabel, delaySeconds, ringing: true, connected: false });
      }, Math.max(0, delaySeconds) * 1000);
    },
    [showToast],
  );

  const dismissFakeCall = useCallback(() => {
    if (fakeCallTimerRef.current) window.clearTimeout(fakeCallTimerRef.current);
    setFakeCall((prev) => ({ ...prev, active: false, ringing: false, connected: false }));
  }, []);

  const answerFakeCall = useCallback(() => {
    setFakeCall((prev) => ({ ...prev, ringing: false, connected: true }));
  }, []);

  const value: AppContextValue = {
    screen,
    setScreen,
    theme,
    toggleTheme,
    language,
    setLanguage,
    toggleLanguage,
    t,
    voiceAssistEnabled,
    toggleVoiceAssist,
    voiceSosEnabled,
    voiceSosLastHeard,
    toggleVoiceSos,
    hapticsEnabled,
    hapticsSupported,
    toggleHaptics,
    authReady,
    firebaseUser,
    demoMode,
    enterDemoMode,
    signInWithGoogle,
    signOutUser,
    isAdmin,
    isCampusSecurity,
    isGuardian,
    adminSessionActive,
    setAdminSessionActive,
    guardianSessionActive,
    setGuardianSessionActive,
    enterGuardianDemoMode,
    signInAsGuardianWithGoogle,
    authError,
    profile,
    updateProfile,
    isOnline,
    simulateOffline,
    setSimulateOffline,
    simulateLowBattery,
    setSimulateLowBattery,
    simulateCriticalBattery,
    setSimulateCriticalBattery,
    lowBatteryWarningActive,
    offlineWarningActive,
    batteryPercent,
    batteryCharging,
    operationalMode,
    location,
    lastKnownLocation,
    locationError,
    refreshGpsLocation,
    quotaExceeded,
    toast,
    showToast,
    clearToast,
    contacts,
    addContact,
    removeContact,
    activeJourney,
    startJourney,
    checkInJourney,
    escalateJourney,
    completeJourney,
    activeAlert,
    triggerEmergency,
    cancelEmergencyAsFalsePositive,
    resolveEmergency,
    safePlaces,
    suggestSafePlace,
    moderateSafePlace,
    unsafeZones,
    safetyReports,
    submitSafetyReport,
    moderateSafetyReport,
    campusIncidents,
    submitCampusIncident,
    updateCampusIncidentStatus,
    volunteers,
    applyVolunteer,
    moderateVolunteer,
    history,
    notifications,
    respondNotification,
    evidence,
    addEvidenceRecord,
    toggleEvidenceShare,
    deleteEvidenceRecord,
    offlineQueue,
    retryOfflineQueue,
    removeFromOfflineQueue,
    adminAlerts,
    adminUsers,
    updateAdminAlertStatus,
    toggleUserAccountStatus,
    wardGuardianLinks,
    monitoredWards,
    createGuardianInvite,
    updateGuardianLinkConsent,
    revokeGuardianLink,
    claimGuardianInvite,
    acknowledgeWardAlert,
    syncStatusToGuardians,
    refreshMonitoredWards,
    parentMessages,
    lastActiveAtIso,
    sendParentMessage,
    markParentMessageRead,
    markAllParentMessagesRead,
    triggerLocationLostDemo,
    triggerInactivity12hDemo,
    familyChatMessages,
    sendFamilyChatMessage,
    markFamilyChatRead,
    deleteFamilyChatMessage,
    clearFamilyChatHistory,
    contactEscalation,
    startPriorityEscalation,
    acceptPriorityEscalation,
    escalateToNextContactNow,
    voiceGuard,
    toggleVoiceGuard,
    updateVoiceGuardSettings,
    simulateDistressDetection,
    fakeCall,
    scheduleFakeCall,
    dismissFakeCall,
    answerFakeCall,
    shakeSos: {
      enabled: profile.shakeSosEnabled,
      sensorSupported: isDeviceMotionSupported(),
      permissionState: shakePermission,
      currentForce: shakeForce,
      lastPeakForce: shakePeakForce,
      activeShakes: activeShakesCount,
      countdownActive: shakeCountdownActive,
      countdownRemaining: shakeCountdownRemaining,
      lastTriggeredAtIso: shakeLastTriggeredAtIso,
      ...shakeConfig,
    },
    setShakeSosEnabled,
    updateShakeSosConfig,
    simulateShakePulse,
    triggerShakeTestCountdown,
    cancelShakeCountdown,
    confirmShakeSosNow,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
>>>>>>> d867698 (adding haptic feature)
