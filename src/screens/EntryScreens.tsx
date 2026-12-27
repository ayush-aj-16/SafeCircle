import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile as updateFirebaseAuthProfile,
} from 'firebase/auth';
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Mic,
  Phone,
  Shield,
  ShieldCheck,
  Users,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { auth } from '../firebase.js';
import { MEDIA_ASSETS } from '../data/demoData';
import {
  PastelIconOrb,
  PastelShieldBrand,
} from '../components/PastelDecor';
import { AboutAppModal } from '../components/AboutAppModal';

export const SplashScreen: React.FC = () => {
  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-[#FFF4F8] via-[#FFF9F2] to-[#EFE8FF] text-[#493B59] px-6 overflow-hidden">
      <div className="absolute w-72 h-72 rounded-full bg-[#FFE0EF]/50 blur-3xl -translate-y-8 -translate-x-10 pointer-events-none" aria-hidden="true" />
      <div className="absolute w-72 h-72 rounded-full bg-[#E1F7EB]/55 blur-3xl translate-y-16 translate-x-12 pointer-events-none" aria-hidden="true" />
      <div className="relative mb-6 animate-float-gentle">
        <div className="absolute -inset-4 rounded-[38px] bg-gradient-to-br from-[#FDE8F2]/80 via-[#F0E8FF]/70 to-[#E2F1FF]/80 blur-xl" aria-hidden="true" />
        <div className="relative w-32 h-32 rounded-[32px] bg-gradient-to-br from-[#FFF9F4] via-[#FDE8F2] to-[#F0E8FF] border-2 border-white shadow-[0_24px_52px_-16px_rgba(143,108,224,0.34)] overflow-hidden flex items-center justify-center">
          <img
            src={MEDIA_ASSETS.splashShield}
            alt="SafeCircle protective shield emblem"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover scale-105"
          />
        </div>
      </div>

      <h1 className="font-display text-4xl font-bold tracking-tight text-[#493B59]">
        SafeCircle
      </h1>
      <p className="text-sm font-semibold text-[#6E5F7E] mt-2">
        Personal Safety &amp; Emergency Response Platform
      </p>

      <div className="mt-8 w-44 h-1.5 rounded-full bg-white/90 border border-white shadow-inner overflow-hidden">
        <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#F49AC1] via-[#9C7EE8] to-[#77B5F2] animate-slide-progress" />
      </div>
    </div>
  );
};

export const OnboardingScreen: React.FC = () => {
  const { setScreen, enterDemoMode, voiceAssistEnabled, toggleVoiceAssist, language, toggleLanguage, t } = useApp();
  const [aboutOpen, setAboutOpen] = useState(false);
  const pillars = [
    {
      icon: MapPin,
      tone: 'mint' as const,
      title: 'SafeRoute & SafeCircle',
      text: 'Weighted route safety estimates, live journey check-ins, and verified assistance points.',
    },
    {
      icon: Mic,
      tone: 'lavender' as const,
      title: 'VoiceGuard Audio',
      text: 'Optional distress sound monitoring with instant cancellation and raw audio kept on device.',
    },
    {
      icon: WifiOff,
      tone: 'butter' as const,
      title: 'Offline Readiness',
      text: 'Local GPS caching, SMS fallback URI preparation, and automatic cloud retry on reconnect.',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <header className="w-full max-w-7xl mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4 border-b border-white/80">
        <div className="flex items-center gap-2.5 shrink-0">
          <PastelShieldBrand size="sm" src={MEDIA_ASSETS.splashShield} />
          <span className="font-display text-xl font-bold text-[#493B59] whitespace-nowrap">
            SafeCircle
          </span>
        </div>

        <nav className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => setAboutOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full bg-white/90 border border-white hover:border-[#D8C5FF] text-xs font-bold text-[#493B59] shadow-sm transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Info className="w-3.5 h-3.5 text-[#7456C9]" />
            About App
          </button>
          <button
            type="button"
            onClick={toggleLanguage}
            aria-label={language === 'en' ? 'Switch language to Hindi' : 'Switch language to English'}
            className="px-3.5 py-2.5 rounded-full bg-white/90 border border-white hover:border-[#D8C5FF] text-xs font-bold text-[#493B59] shadow-sm transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            {language === 'en' ? 'EN / हिं' : 'हिं / EN'}
          </button>
          <button
            type="button"
            onClick={toggleVoiceAssist}
            aria-pressed={voiceAssistEnabled}
            aria-label={voiceAssistEnabled ? 'Turn off Voice Touch Assist' : 'Turn on Voice Touch Assist for low vision'}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full border text-xs font-bold shadow-sm transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              voiceAssistEnabled
                ? 'bg-[#6F53C4] border-[#6F53C4] text-white'
                : 'bg-white/90 border-white text-[#493B59] hover:border-[#D8C5FF]'
            }`}
          >
            {voiceAssistEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5 text-[#7456C9]" />}
            {voiceAssistEnabled ? 'Voice Assist On' : 'Voice Assist'}
          </button>
          <button
            type="button"
            onClick={() => setScreen('register')}
            className="px-4 py-2.5 rounded-full bg-white/90 border border-white hover:border-[#D8C5FF] text-sm font-bold text-[#493B59] hover:text-[#7456C9] shadow-sm transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            Register
          </button>
          <button
            type="button"
            onClick={() => setScreen('guardian_login')}
            className="hidden sm:inline-flex px-4 py-2.5 rounded-full bg-gradient-to-r from-[#E6F9EE] to-[#E5F2FF] border border-white hover:brightness-97 text-sm font-bold text-[#1E5C41] shadow-sm transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            Guardian Portal
          </button>
          <button
            type="button"
            onClick={() => setScreen('admin_login')}
            className="hidden md:inline-flex px-4 py-2.5 rounded-full bg-gradient-to-r from-[#F4ECFF] to-[#FDE8F2] border border-white hover:brightness-97 text-sm font-bold text-[#523996] shadow-sm transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            Admin Console
          </button>
          <button
            type="button"
            onClick={() => setScreen('login')}
            className="px-6 py-2.5 rounded-full pastel-btn-primary text-sm font-display font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sign In
          </button>
        </nav>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-6 py-8 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between space-y-8">
          <div className="space-y-5">
            <p className="text-xs font-bold text-[#7456C9]">
              Personal Safety · Campus &amp; Commute Network · Offline Ready
            </p>

            <h1 className="font-display text-4xl lg:text-5xl font-bold leading-[1.12] text-[#493B59] max-w-xl">
              {t('heroTitle')}
            </h1>

            <p className="text-base text-[#6E5F7E] leading-relaxed max-w-xl">
              {t('heroSubtitle')}
            </p>

            {/* Elevated soft pastel sign-in card */}
            <div className="rounded-[30px] bg-gradient-to-br from-white/95 via-[#FFF9FC]/92 to-[#F3ECFF]/85 backdrop-blur-lg border-2 border-white shadow-[0_22px_48px_-18px_rgba(131,102,206,0.26)] p-5 space-y-3.5 max-w-xl">
              <p className="text-xs font-bold text-[#6E5F7E]">{t('chooseSignIn')}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setScreen('login')}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl pastel-btn-primary px-6 py-4 text-base font-display font-bold cursor-pointer min-h-[54px]"
                >
                  <Shield className="w-5 h-5" />
                  {t('signInNow')}
                </button>
                <button
                  type="button"
                  onClick={enterDemoMode}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#FFF0F7] via-[#F4ECFF] to-[#E9F3FF] hover:brightness-97 border border-white px-6 py-4 text-base font-bold text-[#523996] shadow-[0_8px_20px_-10px_rgba(116,86,201,0.3)] transition-all cursor-pointer min-h-[54px]"
                >
                  {t('exploreDemo')}
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setScreen('register')}
                  className="py-2.5 px-3 rounded-xl bg-white/90 border border-[#EFE2F2] hover:border-[#B9A0F0] text-xs font-bold text-[#493B59] cursor-pointer shadow-sm"
                >
                  Create Account
                </button>
                <button
                  type="button"
                  onClick={() => setScreen('guardian_login')}
                  className="py-2.5 px-3 rounded-xl bg-gradient-to-br from-[#EAFBF1] to-[#E3F3FF] border border-white hover:border-[#7ACBA1] text-xs font-bold text-[#1E5C41] cursor-pointer shadow-sm"
                >
                  Guardian Sign In
                </button>
                <button
                  type="button"
                  onClick={() => setScreen('admin_login')}
                  className="col-span-2 sm:col-span-1 py-2.5 px-3 rounded-xl bg-gradient-to-br from-[#FAF6FF] to-[#FDE8F2] border border-white hover:border-[#B9A0F0] text-xs font-bold text-[#493B59] cursor-pointer shadow-sm"
                >
                  Admin Console
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            {pillars.map((item, idx) => {
              const Icon = item.icon;
              const surface =
                idx === 0
                  ? 'bg-gradient-to-br from-[#F0FBF4] to-[#E7F3FF]/90'
                  : idx === 1
                    ? 'bg-gradient-to-br from-[#F8F3FF] to-[#FDE8F2]/90'
                    : 'bg-gradient-to-br from-[#FFF9EE] to-[#FFE8E0]/90';
              return (
                <div
                  key={item.title}
                  className={`rounded-[24px] ${surface} border-2 border-white p-4 shadow-[0_12px_26px_-14px_rgba(116,86,201,0.18)] space-y-2`}
                >
                  <PastelIconOrb tone={item.tone} size="sm">
                    <Icon className="w-4 h-4" />
                  </PastelIconOrb>
                  <h2 className="font-display text-sm font-semibold text-[#493B59]">
                    {item.title}
                  </h2>
                  <p className="text-xs text-[#6E5F7E] leading-relaxed">
                    {item.text}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-6 relative rounded-[34px] overflow-hidden border-2 border-white shadow-[0_28px_56px_-20px_rgba(131,102,206,0.28)] min-h-[360px] bg-gradient-to-br from-[#FCE8F2] via-[#F2E8FF] to-[#E4F2FF] flex flex-col">
          <img
            src={MEDIA_ASSETS.onboardingJourney}
            alt="Soft 3D clay diorama of a safe, well-lit pastel city and campus promenade"
            referrerPolicy="no-referrer"
            className="w-full flex-1 object-cover min-h-[280px]"
          />
          <div className="bg-gradient-to-r from-white/95 via-[#FFF9FC]/95 to-[#F4EEFF]/95 backdrop-blur-md border-t border-white px-6 py-4">
            <p className="text-xs font-bold text-[#493B59]">Transparent Safety Design</p>
            <p className="text-xs text-[#6E5F7E] mt-1 leading-relaxed">
              Route scores are algorithmic estimates from available data — never a guarantee of safety. SMS delivery requires cellular service, and background audio requires native OS permissions.
            </p>
          </div>
        </div>
      </main>
      <AboutAppModal open={aboutOpen} onClose={() => setAboutOpen(false)} />
    </div>
  );
};

export const LoginScreen: React.FC = () => {
  const {
    setScreen,
    signInWithGoogle,
    signInAsGuardianWithGoogle,
    enterDemoMode,
    enterGuardianDemoMode,
    setAdminSessionActive,
    authError,
  } = useApp();
  const [loginAs, setLoginAs] = useState<'user' | 'guardian' | 'admin'>('user');
  const [authTab, setAuthTab] = useState<'google' | 'email' | 'phone'>('google');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [createEmailAccount, setCreateEmailAccount] = useState(false);
  const [emailAuthBusy, setEmailAuthBusy] = useState(false);
  const [phoneInput, setPhoneInput] = useState('');
  const [pairingCode, setPairingCode] = useState('');
  const [infoNotice, setInfoNotice] = useState<string | null>(null);

  return (
    <div className="min-h-screen flex items-center justify-center p-5 sm:p-8">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-[36px] overflow-hidden border-2 border-white shadow-[0_28px_60px_-20px_rgba(116,86,201,0.25)] bg-white/90 backdrop-blur-xl">
        <div className="lg:col-span-5 relative hidden lg:flex flex-col bg-gradient-to-br from-[#FFF4F8] via-[#F7ECFF] to-[#E7F4FF]">
          <img
            src={MEDIA_ASSETS.heroCommute}
            alt="Confident young woman walking safely along a glowing pastel boulevard"
            referrerPolicy="no-referrer"
            className="w-full flex-1 object-cover object-[78%_28%]"
          />
          <div className="p-7 bg-gradient-to-br from-white/95 to-[#FFF7FB]/95 border-t border-white">
            <PastelIconOrb tone="lavender" size="sm" className="mb-3">
              <ShieldCheck className="w-4 h-4" />
            </PastelIconOrb>
            <h2 className="font-display text-lg font-semibold text-[#493B59]">
              Protected access for members &amp; care teams
            </h2>
            <p className="text-xs text-[#6E5F7E] mt-1.5 leading-relaxed">
              Personal profiles, trusted contacts, and emergency coordinates are isolated by strict owner-only database rules.
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 p-7 sm:p-10 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <PastelShieldBrand size="sm" src={MEDIA_ASSETS.splashShield} />
              <span className="font-display font-bold text-lg text-[#493B59]">SafeCircle</span>
            </div>
            <button
              type="button"
              onClick={() => setScreen('onboarding')}
              className="px-3.5 py-1.5 rounded-full bg-[#F7F1FA] text-xs font-semibold text-[#6E5F7E] hover:text-[#493B59] cursor-pointer"
            >
              Back
            </button>
          </div>

          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#493B59]">
              {loginAs === 'guardian'
                ? 'Parent / Guardian Sign In'
                : loginAs === 'admin'
                  ? 'Admin & Security Sign In'
                  : 'Welcome'}
            </h1>
            <p className="text-sm text-[#6E5F7E] mt-1">
              {loginAs === 'guardian'
                ? 'Monitor a linked family member’s shared location, battery, network, and SOS alerts.'
                : loginAs === 'admin'
                  ? 'Review community reports, safe spots, and redacted emergency response queues.'
                  : 'Sign in with Google for cloud sync, or explore everything right away in Demo Mode.'}
            </p>
          </div>

          {/* Enlarged, highlighted Role Selector */}
          <div className="space-y-2.5">
            <span className="text-xs font-bold text-[#6E5F7E]">Select sign-in role</span>
            <div className="grid grid-cols-3 gap-2.5">
              {(
                [
                  { id: 'user', label: 'User / Student', sub: 'Personal safety', icon: Shield },
                  { id: 'guardian', label: 'Guardian', sub: 'Family monitor', icon: Users },
                  { id: 'admin', label: 'Admin', sub: 'Operations', icon: Lock },
                ] as const
              ).map((opt) => {
                const Icon = opt.icon;
                const active = loginAs === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setLoginAs(opt.id);
                      setInfoNotice(null);
                    }}
                    className={`py-3.5 px-3 rounded-2xl border-2 text-left flex flex-col gap-1 transition-all cursor-pointer min-h-[74px] ${
                      active
                        ? opt.id === 'guardian'
                          ? 'border-[#2D8A64] bg-[#E8F6EE] text-[#1E5C41] shadow-md ring-2 ring-[#2D8A64]/15'
                          : 'border-[#6F53C4] bg-[#F1EBFF] text-[#4B358C] shadow-md ring-2 ring-[#6F53C4]/15'
                        : 'border-[#E5DCE9] bg-[#FAF8FC] text-[#493B59] hover:border-[#C5B3DF] hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-sm font-bold">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{opt.label}</span>
                    </div>
                    <span className="text-[11px] font-medium opacity-80 truncate">{opt.sub}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {loginAs === 'guardian' && (
            <div className="space-y-4">
              <label className="block text-xs font-bold text-[#6E5F7E]">
                Pairing code from user (optional for demo)
                <div className="mt-1.5 flex items-center gap-2 pastel-input px-4 py-3">
                  <KeyRound className="w-4 h-4 text-[#8A7B99] shrink-0" />
                  <input
                    type="text"
                    value={pairingCode}
                    onChange={(e) => setPairingCode(e.target.value.toUpperCase())}
                    maxLength={20}
                    placeholder="e.g., SC-7K4M9P"
                    className="w-full bg-transparent text-sm font-mono uppercase tracking-wider outline-none"
                  />
                </div>
              </label>
              <button
                type="button"
                onClick={() => signInAsGuardianWithGoogle(pairingCode)}
                className="w-full py-4 px-5 rounded-2xl pastel-btn-mint text-base font-display font-bold cursor-pointer flex items-center justify-center gap-2.5 min-h-[54px]"
              >
                <ShieldCheck className="w-5 h-5" />
                Continue as Guardian (Google)
              </button>
              <button
                type="button"
                onClick={enterGuardianDemoMode}
                className="w-full py-3.5 px-5 rounded-2xl bg-[#E8F6EE] border-2 border-[#8AD1AE] text-[#1E5C41] text-sm font-bold hover:brightness-97 transition cursor-pointer"
              >
                Open Guardian Monitor (Demo Mode)
              </button>
              <p className="text-xs text-[#6E5F7E]">
                Guardians only see location, battery, network status, journeys, and alerts that the linked user explicitly chooses to share.
              </p>
            </div>
          )}

          {loginAs === 'admin' && (
            <div className="space-y-3.5">
              <button
                type="button"
                onClick={async () => {
                  await signInWithGoogle();
                  setScreen('admin_dashboard');
                }}
                className="w-full py-4 px-5 rounded-2xl pastel-btn-primary text-base font-display font-bold cursor-pointer flex items-center justify-center gap-2.5 min-h-[54px]"
              >
                <Lock className="w-5 h-5" />
                Continue as Admin (Google)
              </button>
              <button
                type="button"
                onClick={() => {
                  setAdminSessionActive(true);
                  setScreen('admin_dashboard');
                }}
                className="w-full py-3.5 px-5 rounded-2xl bg-[#F1EBFF] border-2 border-[#BFA8EC] text-[#4B358C] text-sm font-bold hover:brightness-97 transition cursor-pointer"
              >
                Open Admin Dashboard Preview (Demo Data)
              </button>
            </div>
          )}

          {loginAs === 'user' && (
            <>
              <div className="grid grid-cols-3 gap-2 p-1.5 rounded-2xl bg-[#F3EEF8] border border-[#E5DCE9]">
                {(['google', 'email', 'phone'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => {
                      setAuthTab(tab);
                      setInfoNotice(null);
                    }}
                    className={`py-3 text-sm font-bold rounded-xl transition-all cursor-pointer ${
                      authTab === tab
                        ? 'bg-white text-[#493B59] shadow-sm border border-[#E0D4EC]'
                        : 'text-[#6E5F7E] hover:text-[#493B59]'
                    }`}
                  >
                    {tab === 'google' ? 'Google' : tab === 'email' ? 'Email' : 'Phone'}
                  </button>
                ))}
              </div>

              {authTab === 'google' && (
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={signInWithGoogle}
                    className="w-full py-4 px-5 rounded-2xl pastel-btn-primary text-base font-display font-bold cursor-pointer flex items-center justify-center gap-2.5 min-h-[56px]"
                  >
                    <Shield className="w-5 h-5" />
                    Continue with Google
                  </button>
                  <p className="text-xs text-[#6E5F7E]">
                    Google Sign-In connects directly to Firebase Authentication for cloud syncing, trusted contacts, and secure account isolation.
                  </p>
                </div>
              )}

              {authTab === 'email' && (
                <form
                  className="space-y-3"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setInfoNotice(null);
                    setEmailAuthBusy(true);
                    try {
                      if (createEmailAccount) {
                        await createUserWithEmailAndPassword(auth, emailInput.trim(), passwordInput);
                        setScreen('dashboard');
                      } else {
                        await signInWithEmailAndPassword(auth, emailInput.trim(), passwordInput);
                        setScreen('dashboard');
                      }
                    } catch (err) {
                      const code = (err as { code?: string })?.code;
                      const messages: Record<string, string> = {
                        'auth/operation-not-allowed': 'Email/Password is disabled for this Firebase project. Enable it in Firebase Console → Authentication → Sign-in method.',
                        'auth/invalid-credential': 'Email or password is incorrect.',
                        'auth/email-already-in-use': 'An account already exists for this email. Choose Sign in instead.',
                        'auth/weak-password': 'Choose a password with at least 6 characters.',
                        'auth/invalid-email': 'Enter a valid email address.',
                        'auth/too-many-requests': 'Too many attempts. Wait a little and try again.',
                      };
                      setInfoNotice(messages[code || ''] || 'Email sign-in could not complete. Check the Firebase Authentication settings and try again.');
                    } finally {
                      setEmailAuthBusy(false);
                    }
                  }}
                >
                  <label className="block text-xs font-bold text-[#6E5F7E]">
                    Email address
                    <div className="mt-1.5 flex items-center gap-2 pastel-input px-3.5 py-2.5">
                      <Mail className="w-4 h-4 text-[#8A7B99]" />
                      <input
                        type="email"
                        required
                        value={emailInput}
                        onChange={(e) => setEmailInput(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full bg-transparent text-sm outline-none"
                      />
                    </div>
                  </label>
                  <label className="block text-xs font-bold text-[#6E5F7E]">
                    Password
                    <div className="mt-1.5 flex items-center gap-2 pastel-input px-3.5 py-2.5">
                      <Lock className="w-4 h-4 text-[#8A7B99]" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={passwordInput}
                        onChange={(e) => setPasswordInput(e.target.value)}
                        autoComplete={createEmailAccount ? 'new-password' : 'current-password'}
                        placeholder="At least 6 characters"
                        className="w-full bg-transparent text-sm outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="p-1 text-[#8A7B99] hover:text-[#493B59] cursor-pointer shrink-0"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </label>
                  <button
                    type="submit"
                    disabled={emailAuthBusy}
                    className="w-full py-3 rounded-full pastel-btn-primary text-sm font-display font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {emailAuthBusy ? 'Please wait…' : createEmailAccount ? 'Create Email Account' : 'Sign In with Email'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCreateEmailAccount((value) => !value);
                      setInfoNotice(null);
                    }}
                    className="w-full text-xs font-semibold text-[#7456C9] hover:underline cursor-pointer"
                  >
                    {createEmailAccount ? 'Already have an account? Sign in' : 'New here? Create an account'}
                  </button>
                </form>
              )}

              {authTab === 'phone' && (
                <form
                  className="space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    setInfoNotice(
                      'Phone OTP authentication requires enabling the Phone provider & SMS billing in Firebase Console → Authentication. Use Google Sign-In or Demo Mode to continue now.',
                    );
                  }}
                >
                  <label className="block text-xs font-bold text-[#6E5F7E]">
                    Mobile number
                    <div className="mt-1.5 flex items-center gap-2 pastel-input px-3.5 py-2.5">
                      <Phone className="w-4 h-4 text-[#8A7B99]" />
                      <input
                        type="tel"
                        required
                        value={phoneInput}
                        onChange={(e) => setPhoneInput(e.target.value)}
                        placeholder="+91 98200 00000"
                        className="w-full bg-transparent text-sm outline-none"
                      />
                    </div>
                  </label>
                  <button
                    type="submit"
                    className="w-full py-3 rounded-full pastel-btn-primary text-sm font-display font-semibold cursor-pointer"
                  >
                    Check Phone OTP Setup
                  </button>
                </form>
              )}
            </>
          )}

          {(infoNotice || authError) && (
            <div className="rounded-2xl border border-[#F3D5A3] bg-[#FFF1D9] p-3.5 text-xs text-[#6B4B16] leading-relaxed font-semibold">
              {infoNotice || authError}
            </div>
          )}

          <div className="pt-4 border-t border-[#EFE4EE] flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={enterDemoMode}
              className="px-5 py-2.5 rounded-full bg-[#F4EFFB] hover:bg-[#EAE1F7] border border-[#CEBFEA] text-sm font-bold text-[#4B358C] transition-colors cursor-pointer"
            >
              Continue in Demo Mode
            </button>
            <div className="flex items-center gap-3 text-xs font-bold text-[#493B59]">
              <button
                type="button"
                onClick={() => setScreen('register')}
                className="px-3.5 py-2 rounded-full bg-white border border-[#E5DCE9] hover:border-[#6F53C4] hover:text-[#6F53C4] cursor-pointer"
              >
                Create profile
              </button>
              <button
                type="button"
                onClick={() => setScreen('admin_login')}
                className="px-3.5 py-2 rounded-full bg-white border border-[#E5DCE9] hover:border-[#6F53C4] hover:text-[#6F53C4] cursor-pointer inline-flex items-center gap-1"
              >
                <Lock className="w-3 h-3" />
                Admin
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const RegisterScreen: React.FC = () => {
  const { setScreen, updateProfile, enterDemoMode, signInWithGoogle, showToast } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<'user' | 'student' | 'guardian'>('student');
  const [micConsent, setMicConsent] = useState(false);
  const [locConsent, setLocConsent] = useState(true);
  const [busy, setBusy] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const persistPendingRegistration = () => {
    const cleanName = name.trim() || 'SafeCircle Member';
    const patch = {
      displayName: cleanName,
      phone: phone.trim(),
      role,
      micConsentGranted: micConsent,
      locationConsentGranted: locConsent,
    };
    try {
      sessionStorage.setItem('safecircle_pending_profile', JSON.stringify(patch));
    } catch {
      // ignore storage errors
    }
    return patch;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);
    const patch = persistPendingRegistration();
    await updateProfile(patch);

    if (email.trim() && password) {
      setBusy(true);
      try {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (cred.user && patch.displayName) {
          await updateFirebaseAuthProfile(cred.user, { displayName: patch.displayName }).catch(() => undefined);
        }
        showToast('Account created and synced with Firebase.', 'success');
        setScreen('dashboard');
        return;
      } catch (err) {
        const code = (err as { code?: string })?.code;
        const messages: Record<string, string> = {
          'auth/email-already-in-use': 'An account already exists for this email. Sign in instead.',
          'auth/weak-password': 'Choose a password with at least 6 characters.',
          'auth/invalid-email': 'Enter a valid email address.',
          'auth/operation-not-allowed':
            'Email/Password sign-up is disabled in Firebase Console. Use Continue with Google below.',
        };
        setRegError(messages[code || ''] || 'Could not create Firebase account. Try Google Sign-In instead.');
      } finally {
        setBusy(false);
      }
      return;
    }

    setDone(true);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-5 sm:p-8">
      <div className="w-full max-w-xl pastel-card-glass p-7 sm:p-9 space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <PastelShieldBrand size="sm" src={MEDIA_ASSETS.splashShield} />
            <h1 className="font-display text-2xl font-bold text-[#493B59]">Create Safety Profile</h1>
          </div>
          <button
            type="button"
            onClick={() => setScreen('login')}
            className="px-3.5 py-1.5 rounded-full bg-[#F7F1FA] text-xs font-semibold text-[#6E5F7E] hover:text-[#493B59] cursor-pointer"
          >
            Sign in
          </button>
        </div>

        {done ? (
          <div className="space-y-4">
            <div className="rounded-2xl bg-[#E4F5EA] border border-[#BFE8CE] p-4 flex items-center gap-2.5 text-[#1E5C41]">
              <Check className="w-5 h-5 shrink-0" />
              <p className="text-sm font-bold">Profile preferences saved locally.</p>
            </div>
            <p className="text-xs text-[#6E5F7E] leading-relaxed">
              Sign in with Google to persist this profile in Cloud Firestore, or open your dashboard directly in Demo Mode.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={signInWithGoogle}
                className="px-6 py-2.5 rounded-full pastel-btn-primary text-sm font-display font-semibold cursor-pointer"
              >
                Sync with Google
              </button>
              <button
                type="button"
                onClick={enterDemoMode}
                className="px-6 py-2.5 rounded-full bg-white border border-[#E9DCE8] text-sm font-semibold text-[#493B59] cursor-pointer"
              >
                Open Dashboard
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block text-xs font-bold text-[#6E5F7E]">
              Full name
              <input
                type="text"
                required
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aarohi Sharma"
                className="mt-1.5 w-full pastel-input px-4 py-2.5 text-sm"
              />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block text-xs font-bold text-[#6E5F7E]">
                Email address (for Firebase account)
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1.5 w-full pastel-input px-4 py-2.5 text-sm"
                />
              </label>
              <label className="block text-xs font-bold text-[#6E5F7E]">
                Password (min 6 characters)
                <div className="mt-1.5 flex items-center gap-2 pastel-input px-4 py-2.5">
                  <input
                    type={showRegPassword ? 'text' : 'password'}
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                    placeholder="Create password"
                    className="w-full bg-transparent text-sm outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPassword((v) => !v)}
                    aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                    className="p-1 text-[#8A7B99] hover:text-[#493B59] cursor-pointer shrink-0"
                  >
                    {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </label>
            </div>
            <label className="block text-xs font-bold text-[#6E5F7E]">
              Emergency phone number
              <input
                type="tel"
                maxLength={32}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98200 00100"
                className="mt-1.5 w-full pastel-input px-4 py-2.5 text-sm"
              />
            </label>
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-[#6E5F7E]">Account type</span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(['student', 'user', 'guardian'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`py-2.5 px-3 rounded-2xl border text-xs font-bold cursor-pointer transition-all ${
                      role === r
                        ? r === 'guardian'
                          ? 'border-[#8AD1AE] bg-[#E4F5EA] text-[#1E5C41]'
                          : 'border-[#CDB7FA] bg-[#F1E9FF] text-[#5B41A8]'
                        : 'border-[#EFE4EE] bg-[#FFFCFA] text-[#6E5F7E]'
                    }`}
                  >
                    {r === 'student' ? 'Student' : r === 'guardian' ? 'Parent / Guardian' : 'Individual User'}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3 pt-2 rounded-2xl bg-[#FFF8FC] border border-[#F2E3EC] p-4">
              <label className="flex items-start gap-2.5 text-xs text-[#6E5F7E] cursor-pointer">
                <input
                  type="checkbox"
                  checked={locConsent}
                  onChange={(e) => setLocConsent(e.target.checked)}
                  className="mt-0.5 accent-[#6F53C4]"
                />
                <span>I consent to foreground GPS location sharing during active SafeCircle journeys and SOS alerts.</span>
              </label>
              <label className="flex items-start gap-2.5 text-xs text-[#6E5F7E] cursor-pointer">
                <input
                  type="checkbox"
                  checked={micConsent}
                  onChange={(e) => setMicConsent(e.target.checked)}
                  className="mt-0.5 accent-[#6F53C4]"
                />
                <span>Enable optional on-device VoiceGuard microphone consent (raw audio stays on device by default).</span>
              </label>
            </div>

            {regError && (
              <div className="rounded-2xl border border-[#F3D5A3] bg-[#FFF1D9] p-3 text-xs font-semibold text-[#6B4B16]">
                {regError}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 rounded-full pastel-btn-primary text-sm font-display font-semibold cursor-pointer disabled:opacity-60"
            >
              {busy ? 'Creating Firebase Account…' : email.trim() && password ? 'Create Account & Connect Firebase' : 'Save Profile & Continue'}
            </button>

            <button
              type="button"
              onClick={() => {
                persistPendingRegistration();
                signInWithGoogle();
              }}
              className="w-full py-3 rounded-full bg-white border border-[#E9DCE8] text-sm font-semibold text-[#493B59] hover:border-[#CDB7FA] cursor-pointer"
            >
              Or Continue with Google
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
