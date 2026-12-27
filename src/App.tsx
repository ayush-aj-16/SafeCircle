import React, { useState } from 'react';
import {
  AlertOctagon,
  BarChart3,
  Battery,
  Bell,
  Clock,
  Compass,
  FileWarning,
  Home,
  Info,
  Lock,
  LogOut,
  Map as MapIcon,
  Menu,
  Mic,
  Moon,
  Navigation,
  Palette,
  QrCode,
  Route,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sun,
  User,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import type { TranslationKey } from './lib/i18n';
import { FakeCallModal } from './components/FakeCallModal';
import { AboutAppModal } from './components/AboutAppModal';
import { FloatingBubble } from './components/FloatingBubble';
import { EmergencyQrModal, EmergencyQrScanView, parseEmergencyQrFromUrl } from './components/EmergencyQrModal';
import { EtaSafetyCheckModal } from './components/EtaSafetyCheckModal';
import { ShakeSosModal } from './components/ShakeSosModal';
import { PastelBackdrop, PastelShieldBrand } from './components/PastelDecor';
import { MEDIA_ASSETS } from './data/demoData';
import { LoginScreen, OnboardingScreen, RegisterScreen, SplashScreen } from './screens/EntryScreens';
import { DashboardScreen, SosScreen } from './screens/DashboardAndSos';
import { SafeCircleJourneyScreen, SafeRouteScreen, SafeSpotScreen } from './screens/NavigationScreens';
import {
  CampusShieldScreen,
  CommunityMapScreen,
  TrustedContactsScreen,
  VoiceGuardScreen,
} from './screens/SafetyModulesScreens';
import {
  AiAssistantScreen,
  BatteryNetworkScreen,
  EmergencyHistoryScreen,
  EvidenceLockerScreen,
  IncidentReportScreen,
  PrivacySettingsScreen,
  UserProfileScreen,
} from './screens/ToolsAndSettingsScreens';
import {
  AdminDashboardScreen,
  AdminLoginScreen,
  EmergencyManagementScreen,
  SafetyAnalyticsScreen,
  UserManagementScreen,
} from './screens/AdminScreens';
import { GuardianDashboardScreen, GuardianLoginScreen } from './screens/GuardianScreens';
import type { ScreenId } from './types/app';

const NAV_GROUPS: {
  label: string;
  items: { id: ScreenId; label: string; icon: React.ComponentType<{ className?: string }> }[];
}[] = [
  {
    label: 'Core Safety',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: Home },
      { id: 'sos', label: 'SOS Emergency', icon: AlertOctagon },
      { id: 'saferoute', label: 'SafeRoute Map', icon: Route },
      { id: 'safecircle', label: 'SafeCircle Journey', icon: Navigation },
      { id: 'safespot', label: 'SafeSpot Places', icon: MapIcon },
    ],
  },
  {
    label: 'Protection Modules',
    items: [
      { id: 'voiceguard', label: 'VoiceGuard AI', icon: Mic },
      { id: 'campus', label: 'CampusShield', icon: ShieldCheck },
      { id: 'community', label: 'Community Map', icon: Users },
      { id: 'contacts', label: 'Trusted Contacts', icon: Users },
    ],
  },
  {
    label: 'Tools & Settings',
    items: [
      { id: 'assistant', label: 'AI Assistant', icon: Compass },
      { id: 'report', label: 'Report Incident', icon: FileWarning },
      { id: 'evidence', label: 'Evidence Locker', icon: Lock },
      { id: 'history', label: 'History', icon: Clock },
      { id: 'profile', label: 'Profile', icon: User },
      { id: 'privacy', label: 'Privacy', icon: Shield },
      { id: 'battery', label: 'Battery & Offline', icon: Battery },
    ],
  },
  {
    label: 'Parent / Guardian',
    items: [
      { id: 'guardian_login', label: 'Guardian Login', icon: Lock },
      { id: 'guardian_dashboard', label: 'Guardian Monitor', icon: Users },
    ],
  },
  {
    label: 'Admin Console',
    items: [
      { id: 'admin_login', label: 'Admin Login', icon: Lock },
      { id: 'admin_dashboard', label: 'Admin Overview', icon: ShieldAlert },
      { id: 'admin_users', label: 'User Directory', icon: Users },
      { id: 'admin_emergencies', label: 'Emergencies', icon: AlertOctagon },
      { id: 'admin_analytics', label: 'Analytics', icon: BarChart3 },
    ],
  },
];

const AppShell: React.FC = () => {
  const {
    screen,
    setScreen,
    authReady,
    firebaseUser,
    theme,
    toggleTheme,
    language,
    toggleLanguage,
    t,
    voiceAssistEnabled,
    toggleVoiceAssist,
    voiceSosEnabled,
    voiceSosPending,
    toggleVoiceSos,
    confirmVoiceSosNow,
    cancelVoiceSosPending,
    sosCountdown,
    confirmSosCountdownNow,
    cancelSosCountdown,
    simpleMode,
    signOutUser,
    profile,
    contacts,
    quotaExceeded,
    toast,
    clearToast,
    popupNotifications,
    dismissPopupNotification,
    fakeCall,
    dismissFakeCall,
    answerFakeCall,
    shakeSos,
    cancelShakeCountdown,
    confirmShakeSosNow,
    activeJourney,
    etaSafetyCheckOpen,
    etaSafetyCheckRemaining,
    etaSafetyCheckTotalSeconds,
    dismissEtaSafetyCheck,
    completeJourney,
    extendJourneyEta,
    escalateJourney,
    isOnline,
    lowBatteryWarningActive,
    offlineWarningActive,
    batteryPercent,
    lastKnownLocation,
  } = useApp();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [topQrOpen, setTopQrOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [scannedQrPayload, setScannedQrPayload] = useState(() => parseEmergencyQrFromUrl());

  const primaryQrContact = [...contacts].sort((a, b) => a.priority - b.priority)[0];
  const topQrPayload = {
    name: profile.displayName || 'SafeCircle Member',
    address: profile.homeAddress || 'Address not set',
    parentName: primaryQrContact
      ? `${primaryQrContact.name} (${primaryQrContact.relationship})`
      : 'Parent / Guardian',
    parentPhone: primaryQrContact?.phone || profile.phone || '112',
    blood: profile.bloodGroup || 'Not specified',
    medical: profile.medicalNotes || 'None listed',
  };

  if (scannedQrPayload) {
    return (
      <div className="relative min-h-screen text-[#493B59]">
        <PastelBackdrop />
        <EmergencyQrScanView
          payload={scannedQrPayload}
          onExit={() => {
            setScannedQrPayload(null);
            if (window.location.search.includes('emergency_qr=1')) {
              window.history.replaceState({}, '', window.location.pathname);
            }
          }}
        />
      </div>
    );
  }

  const navigate = (id: ScreenId) => {
    setScreen(id);
    setDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderScreen = () => {
    switch (screen) {
      case 'splash':
        return <SplashScreen />;
      case 'onboarding':
        return <OnboardingScreen />;
      case 'login':
        return <LoginScreen />;
      case 'register':
        return <RegisterScreen />;
      case 'dashboard':
        return <DashboardScreen />;
      case 'sos':
        return <SosScreen />;
      case 'saferoute':
        return <SafeRouteScreen />;
      case 'safecircle':
        return <SafeCircleJourneyScreen />;
      case 'safespot':
        return <SafeSpotScreen />;
      case 'campus':
        return <CampusShieldScreen />;
      case 'voiceguard':
        return <VoiceGuardScreen />;
      case 'contacts':
        return <TrustedContactsScreen />;
      case 'community':
        return <CommunityMapScreen />;
      case 'report':
        return <IncidentReportScreen />;
      case 'evidence':
        return <EvidenceLockerScreen />;
      case 'assistant':
        return <AiAssistantScreen />;
      case 'history':
        return <EmergencyHistoryScreen />;
      case 'profile':
        return <UserProfileScreen />;
      case 'privacy':
        return <PrivacySettingsScreen />;
      case 'battery':
        return <BatteryNetworkScreen />;
      case 'admin_login':
        return <AdminLoginScreen />;
      case 'admin_dashboard':
        return <AdminDashboardScreen />;
      case 'admin_users':
        return <UserManagementScreen />;
      case 'admin_emergencies':
        return <EmergencyManagementScreen />;
      case 'admin_analytics':
        return <SafetyAnalyticsScreen />;
      case 'guardian_login':
        return <GuardianLoginScreen />;
      case 'guardian_dashboard':
        return <GuardianDashboardScreen />;
      default:
        return <DashboardScreen />;
    }
  };

  const isStandalone = screen === 'splash' || screen === 'onboarding' || screen === 'login' || screen === 'register';
  const isPublicScreen = isStandalone || screen === 'guardian_login' || screen === 'admin_login';

  if (authReady && !firebaseUser && !isPublicScreen) {
    return (
      <div className="relative min-h-screen text-[#493B59]">
        <PastelBackdrop />
        <LoginScreen />
      </div>
    );
  }

  const quotaBanner = quotaExceeded ? (
    <div className="bg-[#FFF1D9] border-b border-[#F5D6A4] text-[#5C4115] px-4 py-2 text-xs text-center sticky top-0 z-50">
      <span>
        Google Maps Platform quota reached. If you are the app owner, visit{' '}
        <a
          href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
          target="_blank"
          rel="noopener noreferrer"
          className="underline font-bold hover:opacity-80"
        >
          maps developer site
        </a>{' '}
        for instructions to update your account.
      </span>
    </div>
  ) : null;

  if (isStandalone) {
    return (
      <div className="relative min-h-screen text-[#493B59]">
        <PastelBackdrop />
        {quotaBanner}
        {renderScreen()}
        <FakeCallModal config={fakeCall} onDismiss={dismissFakeCall} onAnswer={answerFakeCall} />
        <ShakeSosModal
          active={shakeSos.countdownActive}
          remainingSeconds={shakeSos.countdownRemaining}
          totalSeconds={shakeSos.countdownSeconds}
          onCancel={cancelShakeCountdown}
          onSendNow={confirmShakeSosNow}
        />
      </div>
    );
  }

  const bottomTabs: { id: ScreenId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Home', icon: Home },
    { id: 'saferoute', label: 'Route', icon: Route },
    { id: 'sos', label: 'SOS', icon: AlertOctagon },
    { id: 'voiceguard', label: 'Voice', icon: Mic },
  ];

  return (
    <div className="relative min-h-screen text-[#493B59] flex flex-col">
      <PastelBackdrop />
      {quotaBanner}

      <div className="flex flex-1 min-h-0">
        {/* Desktop Soft Pastel Sidebar */}
        <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r border-white/90 bg-gradient-to-b from-white/88 via-[#FFF9FC]/84 to-[#F3EEFF]/80 backdrop-blur-xl shadow-[8px_0_32px_-20px_rgba(131,102,206,0.22)] sticky top-0 h-screen overflow-y-auto px-4 py-5 space-y-6">
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="flex items-center gap-3 px-2 text-left cursor-pointer group"
          >
            <PastelShieldBrand size="sm" src={MEDIA_ASSETS.splashShield} />
            <span className="font-display font-bold text-lg tracking-tight text-[#493B59] whitespace-nowrap group-hover:text-[#7456C9] transition-colors">
              SafeCircle
            </span>
          </button>

          <div className="space-y-5 flex-1">
            {NAV_GROUPS.map((group) => (
              <div key={group.label} className="space-y-1">
                <p className="px-3 text-[11px] font-bold text-[#8A7B99] mb-1.5">
                  {group.label}
                </p>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = screen === item.id;
                  const isSosItem = item.id === 'sos';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigate(item.id)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                        active
                          ? isSosItem
                            ? 'bg-gradient-to-r from-[#FFE2DA] to-[#FFE0EF] text-[#B82C4A] shadow-[0_6px_14px_-8px_rgba(235,74,106,0.4)] border border-white'
                            : 'bg-gradient-to-r from-[#EFE6FF] via-[#FCE6F2] to-[#E5F2FF] text-[#5B41A8] shadow-[0_6px_14px_-8px_rgba(116,86,201,0.35)] border border-white'
                          : isSosItem
                            ? 'text-[#C83752] hover:bg-[#FFE3DC]/70'
                            : 'text-[#6E5F7E] hover:bg-white/80 hover:text-[#493B59]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{t(`nav_${item.id}` as TranslationKey) || item.label}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </aside>

        {/* Main Column */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Airy Pastel Top Bar */}
          <header className="sticky top-0 z-30 min-h-14 py-2 px-3 sm:px-6 lg:px-8 border-b border-white/90 bg-white/75 backdrop-blur-xl shadow-[0_6px_24px_-16px_rgba(131,102,206,0.18)] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open menu"
                className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/90 border border-[#ECDFF0] text-[#493B59] cursor-pointer shrink-0"
              >
                <Menu className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('dashboard')}
                className="lg:hidden flex items-center gap-2 cursor-pointer shrink-0"
              >
                <PastelShieldBrand size="sm" src={MEDIA_ASSETS.splashShield} />
                <span className="font-display font-bold text-sm sm:text-base text-[#493B59] whitespace-nowrap">
                  SafeCircle
                </span>
              </button>
              <span className="hidden lg:inline text-xs font-semibold text-[#6E5F7E] whitespace-nowrap">
                {isOnline ? t('connectedReady') : t('offlineQueueActive')}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
              {!simpleMode && (
                <>
                  <button
                    type="button"
                    onClick={toggleLanguage}
                    aria-label={language === 'en' ? 'Switch language to Hindi' : 'Switch language to English'}
                    title="Switch English / Hindi"
                    className="inline-flex items-center gap-1 h-9 px-3 rounded-full bg-white/90 border border-[#ECDFF0] text-xs font-bold text-[#493B59] hover:bg-[#F3ECFF] shadow-sm transition-colors cursor-pointer shrink-0"
                  >
                    {language === 'en' ? 'EN / हिं' : 'हिं / EN'}
                  </button>
                  <button
                    type="button"
                    onClick={signOutUser}
                    className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/90 border border-[#ECDFF0] text-xs font-bold text-[#493B59] hover:bg-[#FCE8F0] shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5 text-[#7456C9]" />
                    {t('logOut')}
                  </button>
                  <button
                    type="button"
                    onClick={toggleVoiceAssist}
                    aria-pressed={voiceAssistEnabled}
                    aria-label={voiceAssistEnabled ? 'Turn off Voice Touch Assist' : 'Turn on Voice Touch Assist for low vision'}
                    title="Voice Touch Assist (speaks button names on touch — turn on each session)"
                    className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-full border text-xs font-bold shadow-sm transition-colors cursor-pointer shrink-0 ${
                      voiceAssistEnabled
                        ? 'bg-[#6F53C4] border-[#6F53C4] text-white'
                        : 'bg-white/90 border-[#ECDFF0] text-[#493B59] hover:bg-[#F3ECFF]'
                    }`}
                  >
                    {voiceAssistEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-[#7456C9]" />}
                    <span className="hidden md:inline">{voiceAssistEnabled ? t('voiceOn') : t('voiceAssist')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-white/90 border border-[#ECDFF0] text-xs font-semibold text-[#493B59] hover:bg-[#FDE8F2] shadow-sm transition-colors cursor-pointer shrink-0"
                    aria-label={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
                    title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
                  >
                    {theme === 'light' ? (
                      <Moon className="w-4 h-4 text-[#7456C9]" />
                    ) : (
                      <Sun className="w-4 h-4 text-[#E59819]" />
                    )}
                    <span className="hidden md:inline">{theme === 'light' ? 'Dark' : 'Light'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAboutOpen(true)}
                    aria-label="About SafeCircle App"
                    title="About the app & all features"
                    className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-white/90 border border-[#ECDFF0] text-xs font-bold text-[#493B59] hover:bg-[#F5EFFF] shadow-sm transition-colors cursor-pointer shrink-0"
                  >
                    <Info className="w-3.5 h-3.5 text-[#6F53C4]" />
                    <span className="hidden md:inline">About</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTopQrOpen(true)}
                    aria-label="Open Emergency ID QR Code"
                    title="Emergency ID QR (address & parent phone if unconscious)"
                    className="inline-flex items-center gap-1.5 h-8 sm:h-9 px-2.5 sm:px-3 rounded-full bg-white/95 border border-[#D8C5FF] text-xs font-bold text-[#493B59] hover:bg-[#F5EFFF] shadow-sm transition-colors cursor-pointer shrink-0"
                  >
                    <QrCode className="w-4 h-4 text-[#6F53C4]" />
                    <span className="hidden sm:inline">Emergency QR</span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => navigate('battery')}
                title="Battery & Offline Status"
                className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-full border text-xs font-bold shadow-sm transition-colors cursor-pointer shrink-0 ${
                  lowBatteryWarningActive
                    ? 'bg-[#FFE3DC] border-[#F5B7AC] text-[#9C3325] animate-pulse'
                    : 'bg-white/90 border-[#ECDFF0] text-[#493B59] hover:bg-[#FAF7FC]'
                }`}
              >
                <Battery className="w-3.5 h-3.5" />
                <span className="tabular-nums">{batteryPercent}%</span>
                {lowBatteryWarningActive && (
                  <span className="hidden sm:inline">· Discharging</span>
                )}
              </button>
              <button
                type="button"
                onClick={toggleVoiceSos}
                aria-pressed={voiceSosEnabled}
                aria-label={voiceSosEnabled ? 'Turn off Voice SOS' : 'Turn on Voice-activated SOS'}
                title="Voice SOS (say Help, SOS, Bachao, or your Safe Word)"
                className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-full border text-xs font-bold shadow-sm transition-colors cursor-pointer shrink-0 ${
                  voiceSosEnabled
                    ? 'bg-[#EB4A6A] border-[#EB4A6A] text-white'
                    : 'bg-white/90 border-[#F7C2B8] text-[#A8273E] hover:bg-[#FFE8EE]'
                }`}
              >
                <Mic className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{voiceSosEnabled ? 'Voice SOS: ON' : 'Voice SOS'}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('sos')}
                className="px-4 py-2 rounded-full pastel-btn-sos text-xs font-display font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t('sos')}
              </button>
            </div>
          </header>

          {(lowBatteryWarningActive || offlineWarningActive) && (
            <button
              type="button"
              onClick={() => navigate('battery')}
              className={`w-full px-4 sm:px-6 lg:px-8 py-2.5 border-b text-xs flex flex-wrap items-center justify-between gap-2 text-left cursor-pointer ${
                lowBatteryWarningActive
                  ? 'bg-gradient-to-r from-[#FFE3DC] to-[#FDE8F2] border-[#F7C2B8] text-[#7D271E]'
                  : 'bg-gradient-to-r from-[#FFF3DC] to-[#FFECE1] border-[#F3D5A3] text-[#6B4B16]'
              }`}
            >
              <span className="font-bold inline-flex items-center gap-2">
                <Battery className="w-4 h-4 shrink-0" />
                {lowBatteryWarningActive && offlineWarningActive
                  ? `Phone Discharging (${batteryPercent}%) & Offline — alerts queued locally`
                  : lowBatteryWarningActive
                    ? `Phone Discharging — Low Battery (${batteryPercent}%). Connect charger; last location saved.`
                    : 'Offline Warning — device disconnected, emergency queue active'}
              </span>
              <span className="font-mono text-[11px] tabular-nums">
                Last location: {lastKnownLocation.lat.toFixed(4)}, {lastKnownLocation.lng.toFixed(4)}
              </span>
            </button>
          )}

          <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
            {renderScreen()}
          </main>
        </div>
      </div>

      {/* Cute Rounded Mobile Bottom Tab Bar */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 pb-safe border-t border-white/95 bg-white/88 backdrop-blur-xl grid grid-cols-5 items-center shadow-[0_-10px_28px_-14px_rgba(116,86,201,0.22)]">
        {bottomTabs.map((t) => {
          const Icon = t.icon;
          const active = screen === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => navigate(t.id)}
              className={`flex flex-col items-center justify-center min-h-[44px] cursor-pointer transition-transform active:scale-95 ${
                t.id === 'sos'
                  ? 'text-[#E53E60]'
                  : active
                    ? 'text-[#7456C9]'
                    : 'text-[#8A7B99]'
              }`}
            >
              <span
                className={`p-1.5 rounded-full transition-colors ${
                  t.id === 'sos'
                    ? 'bg-gradient-to-br from-[#FFE3DC] to-[#FFE0EF] shadow-sm'
                    : active
                      ? 'bg-gradient-to-br from-[#F0E8FF] to-[#FDE8F2]'
                      : ''
                }`}
              >
                <Icon className="w-4 h-4" />
              </span>
              <span className="text-[10px] font-bold mt-0.5">{t.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="flex flex-col items-center justify-center min-h-[44px] text-[#8A7B99] cursor-pointer"
        >
          <span className="p-1.5 rounded-full">
            <Menu className="w-4 h-4" />
          </span>
          <span className="text-[10px] font-bold mt-0.5">All</span>
        </button>
      </nav>

      {/* Mobile Navigation Drawer covering all screens */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-[#493B59]/22 backdrop-blur-sm flex justify-end">
          <div className="w-80 max-w-[88vw] h-full bg-gradient-to-b from-[#FFFDFB] via-[#FFF6FA] to-[#F2ECFF] p-5 overflow-y-auto space-y-5 border-l-2 border-white shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="font-display font-bold text-lg text-[#493B59]">All SafeCircle Modules</span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="w-9 h-9 rounded-full bg-gradient-to-br from-[#FDE8F2] to-[#F0E8FF] text-[#493B59] border border-white flex items-center justify-center cursor-pointer shadow-sm"
                aria-label="Close navigation menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  signOutUser();
                }}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl bg-white border border-[#ECDFF0] text-xs font-bold text-[#493B59] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 text-[#7456C9]" />
                {t('logOut')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  setAboutOpen(true);
                }}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl bg-white border border-[#ECDFF0] text-xs font-bold text-[#493B59] cursor-pointer"
              >
                <Info className="w-3.5 h-3.5 text-[#6F53C4]" />
                About App
              </button>
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  setTopQrOpen(true);
                }}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl bg-white border border-[#D8C5FF] text-xs font-bold text-[#493B59] cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5 text-[#6F53C4]" />
                Emergency QR
              </button>
            </div>
            {NAV_GROUPS.map((group) => (
              <div key={group.label} className="space-y-1">
                <p className="text-[11px] font-bold text-[#8A7B99] px-2 mb-1.5">{group.label}</p>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = screen === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigate(item.id)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-full text-xs font-semibold cursor-pointer ${
                        active
                          ? 'bg-gradient-to-r from-[#EFE6FF] to-[#FDE8F2] text-[#5B41A8] border border-white shadow-sm'
                          : 'text-[#6E5F7E] hover:bg-white/75'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{t(`nav_${item.id}` as TranslationKey) || item.label}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Global Popup Notifications (for every notification & alert) */}
      {popupNotifications.length > 0 && (
        <div
          aria-live="polite"
          className="fixed top-16 right-3 sm:right-6 z-50 w-[calc(100%-1.5rem)] sm:w-96 space-y-2.5 pointer-events-none"
        >
          {popupNotifications.map((pop) => (
            <div
              key={pop.id}
              className={`pointer-events-auto rounded-2xl border-2 p-3.5 shadow-2xl backdrop-blur-xl flex items-start justify-between gap-3 transition-all ${
                pop.kind === 'error'
                  ? 'bg-[#FFE3DC]/95 border-[#F5B7AC] text-[#7D271E]'
                  : pop.kind === 'warn'
                    ? 'bg-[#FFF3DC]/95 border-[#F3D5A3] text-[#6B4B16]'
                    : pop.kind === 'success'
                      ? 'bg-[#E1F7EB]/95 border-[#8AD1AE] text-[#1E5C41]'
                      : 'bg-white/95 border-[#D8C5FF] text-[#493B59]'
              }`}
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <Bell className="w-4 h-4 mt-0.5 shrink-0" />
                <div className="min-w-0 space-y-0.5">
                  <p className="font-display text-xs font-bold truncate">{pop.title}</p>
                  <p className="text-[11px] leading-snug break-words">{pop.body}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => dismissPopupNotification(pop.id)}
                aria-label="Dismiss popup notification"
                className="p-1 rounded-full opacity-70 hover:opacity-100 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Soft Pastel Toast Feedback */}
      {toast && (
        <div
          className={`fixed top-[68px] left-4 right-4 sm:left-auto sm:top-auto sm:bottom-6 sm:right-6 z-50 sm:max-w-sm rounded-3xl border px-4 py-3 text-xs font-semibold shadow-[0_14px_30px_-12px_rgba(116,86,201,0.28)] flex items-center justify-between gap-3 ${
            toast.kind === 'error'
              ? 'bg-gradient-to-r from-[#FFE3DC] to-[#FFE0EF] text-[#7D271E] border-white'
              : toast.kind === 'warn'
                ? 'bg-gradient-to-r from-[#FFF3DC] to-[#FFECE1] text-[#6B4B16] border-white'
                : toast.kind === 'success'
                  ? 'bg-gradient-to-r from-[#E1F7EB] to-[#E2F1FF] text-[#1E5C41] border-white'
                  : 'bg-gradient-to-r from-[#F0E8FF] to-[#FDE8F2] text-[#493B59] border-white'
          }`}
        >
          <span>{toast.message}</span>
          <button type="button" onClick={clearToast} className="opacity-70 hover:opacity-100 cursor-pointer" aria-label="Dismiss notification">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <FakeCallModal config={fakeCall} onDismiss={dismissFakeCall} onAnswer={answerFakeCall} />
      <ShakeSosModal
        active={shakeSos.countdownActive}
        remainingSeconds={shakeSos.countdownRemaining}
        totalSeconds={shakeSos.countdownSeconds}
        onCancel={cancelShakeCountdown}
        onSendNow={confirmShakeSosNow}
      />
      <EtaSafetyCheckModal
        open={etaSafetyCheckOpen && Boolean(activeJourney)}
        destinationLabel={activeJourney?.destinationLabel || ''}
        remainingSeconds={etaSafetyCheckRemaining}
        totalSeconds={etaSafetyCheckTotalSeconds}
        onConfirmSafe={() => {
          void completeJourney(false);
        }}
        onExtendTime={(mins) => extendJourneyEta(mins)}
        onNeedHelp={() => {
          void escalateJourney();
        }}
        onMinimize={dismissEtaSafetyCheck}
      />
      <EmergencyQrModal
        open={topQrOpen}
        onClose={() => setTopQrOpen(false)}
        payload={topQrPayload}
        onPreviewScan={() => {
          setTopQrOpen(false);
          setScannedQrPayload(topQrPayload);
        }}
      />
      <AboutAppModal open={aboutOpen} onClose={() => setAboutOpen(false)} />
      {screen !== 'dashboard' && <FloatingBubble />}
      {voiceSosPending && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-[28px] bg-white border-2 border-[#F5B7AC] shadow-2xl p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#FFE3DC] text-[#C83752] mx-auto flex items-center justify-center">
              <Mic className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wide text-[#C83752]">
                Voice Command Confirmation
              </p>
              <h2 className="font-display text-xl font-bold text-[#493B59]">
                Heard &ldquo;{voiceSosPending.keyword}&rdquo;
              </h2>
              <p className="text-xs text-[#6E5F7E]">
                Sending SOS in <span className="font-mono font-bold text-[#C83752]">{voiceSosPending.remainingSeconds}s</span>. Say &ldquo;Cancel&rdquo; or tap below to stop.
              </p>
            </div>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={cancelVoiceSosPending}
                className="flex-1 py-2.5 rounded-full bg-white border border-[#EFE4EE] text-xs font-bold text-[#493B59] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmVoiceSosNow}
                className="flex-1 py-2.5 rounded-full pastel-btn-sos text-xs font-display font-bold cursor-pointer"
              >
                Send SOS Now
              </button>
            </div>
          </div>
        </div>
      )}
      {sosCountdown && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-[30px] bg-white border-2 border-[#F5B7AC] shadow-2xl p-6 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-[#FFE3DC] text-[#C83752] mx-auto flex items-center justify-center font-mono text-2xl font-bold border-2 border-[#F5B7AC] animate-pulse">
              {sosCountdown.remainingSeconds}s
            </div>
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wide text-[#C83752]">
                Prevent Accidental SOS · Beep Active
              </p>
              <h2 className="font-display text-xl font-bold text-[#493B59]">
                Sending SOS in {sosCountdown.remainingSeconds} seconds
              </h2>
              <p className="text-xs text-[#6E5F7E]">
                Tap Cancel below if you pressed SOS by mistake.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={cancelSosCountdown}
                className="flex-1 py-3 rounded-full bg-white border-2 border-[#EFE4EE] text-xs font-bold text-[#493B59] hover:bg-[#FAF7FC] cursor-pointer"
              >
                Cancel (Mistake)
              </button>
              <button
                type="button"
                onClick={confirmSosCountdownNow}
                className="flex-1 py-3 rounded-full pastel-btn-sos text-xs font-display font-bold cursor-pointer"
              >
                Send SOS Now
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
