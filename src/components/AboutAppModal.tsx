import React, { useEffect, useState } from 'react';
import {
  AlertOctagon,
  Camera,
  ChevronLeft,
  ChevronRight,
  Compass,
  Hospital,
  Info,
  MessageCircle,
  Mic,
  Navigation,
  PhoneCall,
  QrCode,
  ShieldCheck,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MEDIA_ASSETS } from '../data/demoData';

interface GuideItem {
  icon: React.ComponentType<{ className?: string }>;
  image: string;
  enTitle: string;
  hiTitle: string;
  enSteps: string;
  hiSteps: string;
}

const GUIDE_ITEMS: GuideItem[] = [
  {
    icon: AlertOctagon,
    image: MEDIA_ASSETS.splashShield,
    enTitle: '1. Emergency SOS, Live Camera & Exit Routes',
    hiTitle: '1. आपातकालीन SOS, लाइव कैमरा और सुरक्षित रास्ते',
    enSteps:
      'Tap the red SOS button anytime you feel unsafe. Front & rear cameras, microphone, and auto-flash in dark areas start automatically, GPS & timestamp are logged, and the 3 safest nearby exit routes are shown.',
    hiSteps:
      'असुरक्षित महसूस होने पर लाल SOS बटन दबाएं। आगे-पीछे का कैमरा, माइक और अंधेरे में ऑटो-फ्लैश चालू हो जाता है, लोकेशन व समय सेव होता है, और पास के 3 सबसे सुरक्षित रास्ते दिखते हैं।',
  },
  {
    icon: Mic,
    image: MEDIA_ASSETS.voiceGuardConcept,
    enTitle: '2. Voice SOS, VoiceGuard AI & Shake-to-SOS',
    hiTitle: '2. आवाज़ SOS, वॉइसगार्ड AI और शेक-टू-SOS',
    enSteps:
      'Turn on Voice SOS and say "Help", "SOS", or "Bachao" (with a 5-second voice/tap confirmation). Enable Shake-to-SOS to trigger help by shaking your phone, or use VoiceGuard acoustic monitoring on-device.',
    hiSteps:
      'Voice SOS चालू करके "Help", "SOS" या "बचाओ" बोलें (5 सेकंड की पुष्टि के साथ)। फोन हिलाकर मदद भेजने के लिए Shake-to-SOS और ध्वनि पहचान के लिए VoiceGuard AI का उपयोग करें।',
  },
  {
    icon: Navigation,
    image: MEDIA_ASSETS.onboardingJourney,
    enTitle: '3. SafeRoute Network Comparison & SafeCircle Check-In',
    hiTitle: '3. सेफरूट नेटवर्क तुलना और सुरक्षित यात्रा चेक-इन',
    enSteps:
      'Compare routes by safety score, lighting, destination ETA, and mobile network ahead (Online, Available, or Offline). Track your live journey with SafeCircle and confirm "Yes, I Reached Safely" when arriving.',
    hiSteps:
      'रास्ते की रोशनी, अनुमानित समय और आगे नेटवर्क (Online / Available / Offline) की तुलना करें। SafeCircle से लाइव यात्रा साझा करें और पहुँचने पर "हाँ, मैं सुरक्षित पहुँच गई" दबाएं।',
  },
  {
    icon: Hospital,
    image: MEDIA_ASSETS.campusWalkway,
    enTitle: '4. Nearby Hospital, Medical, Washroom & Police',
    hiTitle: '4. नज़दीकी अस्पताल, मेडिकल, शौचालय और पुलिस',
    enSteps:
      'View the closest Hospital, Medical/Pharmacy, Public Toilet/Washroom, and Police Station from your GPS coordinates with distance, one-tap Call buttons, and Google Maps walking/driving directions.',
    hiSteps:
      'अपने स्थान से सबसे पास का अस्पताल, मेडिकल स्टोर, पब्लिक टॉयलेट और पुलिस स्टेशन दूरी के साथ देखें, और एक टैप में कॉल या मैप रास्ता खोलें।',
  },
  {
    icon: MessageCircle,
    image: MEDIA_ASSETS.heroCommute,
    enTitle: '5. Parent Chat, Recorded Audio & Priority Escalation',
    hiTitle: '5. माता-पिता से चैट, रिकॉर्ड आवाज़ और प्राथमिकता अलर्ट',
    enSteps:
      'Chat with parents with read receipts and deletable history. Send the preloaded "I don’t feel safe" message or your own pre-recorded voice note—if contact #1 does not accept, it automatically escalates to contact #2. Auto-alerts also send at <10% battery, location loss, or 12h inactivity.',
    hiSteps:
      'माता-पिता से चैट करें और रीड स्टेटस देखें। "I don’t feel safe" या रिकॉर्ड की गई आवाज़ भेजें—अगर पहला व्यक्ति न देखे तो दूसरा व्यक्ति अलर्ट पाता है। बैटरी 10% से कम होने, लोकेशन बंद होने या 12 घंटे निष्क्रिय रहने पर भी अलर्ट जाता है।',
  },
  {
    icon: Camera,
    image: MEDIA_ASSETS.onboardingJourney,
    enTitle: '6. Share Cab / Vehicle Photo & Number Plate',
    hiTitle: '6. कैब / वाहन फोटो और नंबर प्लेट साझा करें',
    enSteps:
      'When travelling by cab, auto, or bus, enter the vehicle number plate or upload/take a photo in SafeCircle Journey or Dashboard Chat to send directly to your parents with your live GPS.',
    hiSteps:
      'कैब, ऑटो या बस से सफर करते समय गाड़ी का नंबर प्लेट या फोटो सीधे अपने माता-पिता को लाइव लोकेशन के साथ भेजें।',
  },
  {
    icon: PhoneCall,
    image: MEDIA_ASSETS.userAvatar,
    enTitle: '7. Fake Call, Ambulance (108) & Harassment Portal',
    hiTitle: '7. नकली कॉल, एम्बुलेंस (108) और उत्पीड़न शिकायत',
    enSteps:
      'Trigger a realistic Fake Incoming Call with spoken voice lines to exit uncomfortable situations. Tap Ambulance (108/102) for medical emergencies, or file an anonymous harassment/cybercrime complaint directly on cybercrime.gov.in.',
    hiSteps:
      'असहज स्थिति से निकलने के लिए आवाज़ वाली Fake Call बजाएं। मेडिकल मदद के लिए 108/102 दबाएं, या cybercrime.gov.in पर गुमनाम उत्पीड़न शिकायत दर्ज करें।',
  },
  {
    icon: QrCode,
    image: MEDIA_ASSETS.splashShield,
    enTitle: '8. Offline SOS Queue & Emergency ID QR',
    hiTitle: '8. ऑफ़लाइन SOS कतार और इमरजेंसी QR कार्ड',
    enSteps:
      'Without internet, SOS alerts queue locally with an SMS draft and auto-sync when online. Anyone can scan your Emergency ID QR code to see your address, parent phone, blood group, and medical notes if you are unconscious.',
    hiSteps:
      'इंटरनेट न होने पर SOS ऑफ़लाइन सेव होकर SMS ड्राफ्ट बनाता है और नेटवर्क आते ही सिंक हो जाता है। बेहोशी में कोई भी आपका Emergency QR स्कैन करके पता, ब्लड ग्रुप और नंबर देख सकता है।',
  },
  {
    icon: Compass,
    image: MEDIA_ASSETS.voiceGuardConcept,
    enTitle: '9. Voice Assist, Simple Mode, Dark Mode & AI Chatbot',
    hiTitle: '9. वॉइस असिस्ट, सरल मोड, डार्क मोड और AI चैटबॉट',
    enSteps:
      'Turn on Voice Assist to hear button names on touch, Context-Aware Audio Guidance for spoken status, Haptics for vibration, Simple Mode in Settings for large buttons, English/Hindi, Dark Mode, and speak to the AI Safety Assistant.',
    hiSteps:
      'छूने पर बटन सुनने के लिए Voice Assist, स्थिति सुनने के लिए Audio Guidance, बड़े बटनों के लिए Simple Mode, हिंदी/अंग्रेज़ी, डार्क मोड और बोलकर AI Safety Assistant चैटबॉट का उपयोग करें।',
  },
];

export const AboutAppModal: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const { language } = useApp();
  const [guideLang, setGuideLang] = useState<'en' | 'hi'>(language);
  const [viewMode, setViewMode] = useState<'video' | 'step' | 'all'>('video');
  const [stepIdx, setStepIdx] = useState(0);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);

  const stopSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingIdx(null);
  };

  useEffect(() => {
    if (!open) {
      stopSpeech();
    }
  }, [open]);

  if (!open) return null;

  const speakText = (text: string, idx: number) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speakingIdx === idx) {
      stopSpeech();
      return;
    }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = guideLang === 'hi' ? 'hi-IN' : 'en-IN';
    u.rate = 0.96;
    u.onend = () => setSpeakingIdx(null);
    setSpeakingIdx(idx);
    window.speechSynthesis.speak(u);
  };

  const current = GUIDE_ITEMS[stepIdx] || GUIDE_ITEMS[0];
  const CurrentIcon = current.icon;
  const currentTitle = guideLang === 'hi' ? current.hiTitle : current.enTitle;
  const currentBody = guideLang === 'hi' ? current.hiSteps : current.enSteps;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-[30px] bg-white border border-[#EFE4EE] shadow-2xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#F3EEFF] text-[#6F53C4] flex items-center justify-center shrink-0">
              <Video className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#6F53C4]">
                {guideLang === 'hi' ? 'ऐप वीडियो और फोटो गाइड' : 'Interactive Video & Visual Guide'}
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#493B59]">
                {guideLang === 'hi' ? 'SafeCircle के सभी फ़ीचर समझें' : 'Every SafeCircle Feature Explained'}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-full bg-[#FAF7FC] border border-[#EFE4EE] p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  stopSpeech();
                  setGuideLang('en');
                }}
                className={`px-3 py-1 rounded-full cursor-pointer ${
                  guideLang === 'en' ? 'bg-[#6F53C4] text-white' : 'text-[#6E5F7E]'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => {
                  stopSpeech();
                  setGuideLang('hi');
                }}
                className={`px-3 py-1 rounded-full cursor-pointer ${
                  guideLang === 'hi' ? 'bg-[#6F53C4] text-white' : 'text-[#6E5F7E]'
                }`}
              >
                हिंदी
              </button>
            </div>
            <div className="inline-flex rounded-full bg-[#FAF7FC] border border-[#EFE4EE] p-1 text-xs font-bold">
              {(
                [
                  { id: 'video', label: guideLang === 'hi' ? 'वीडियो' : 'Video' },
                  { id: 'step', label: guideLang === 'hi' ? 'स्टेप' : 'Steps' },
                  { id: 'all', label: guideLang === 'hi' ? 'सभी' : 'All' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    stopSpeech();
                    setViewMode(tab.id);
                  }}
                  className={`px-3 py-1 rounded-full cursor-pointer ${
                    viewMode === tab.id ? 'bg-[#6F53C4] text-white' : 'text-[#6E5F7E]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                onClose();
              }}
              aria-label="Close About dialog"
              className="p-2 rounded-full bg-[#FAF7FC] hover:bg-[#F3EEFF] text-[#6E5F7E] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {viewMode === 'video' && (
          <div className="rounded-3xl overflow-hidden border-2 border-[#DFD2FA] bg-[#161122] text-white shadow-xl">
            <video
              controls
              playsInline
              preload="metadata"
              src="/videos/safecircle-guide.mp4"
              className="w-full aspect-video bg-black"
            />
            <div className="p-4 bg-[#1D172B] flex flex-wrap items-center justify-between gap-2 text-xs">
              <p className="text-white/85 font-semibold">
                {guideLang === 'hi'
                  ? 'SafeCircle फ़ीचर वीडियो गाइड — नीचे स्टेप या सभी कार्ड भी देख सकती हैं।'
                  : 'SafeCircle Feature Video Guide — switch to Steps or All tabs anytime for detailed cards.'}
              </p>
              <button
                type="button"
                onClick={() => setViewMode('step')}
                className="px-3.5 py-1.5 rounded-full bg-[#6F53C4] text-white font-bold cursor-pointer"
              >
                {guideLang === 'hi' ? 'स्टेप गाइड देखें →' : 'Open Step Guide →'}
              </button>
            </div>
          </div>
        )}

        {viewMode === 'step' && (
          <div className="rounded-3xl border border-[#EFE4EE] bg-[#FAF7FC] overflow-hidden space-y-4 p-4 sm:p-5">
            <img
              src={current.image}
              alt={currentTitle}
              className="w-full h-48 sm:h-56 object-cover rounded-2xl border border-white shadow-sm"
            />
            <div className="space-y-2">
              <p className="font-display text-lg font-bold text-[#493B59] flex items-center gap-2">
                <CurrentIcon className="w-5 h-5 text-[#6F53C4] shrink-0" />
                {currentTitle}
              </p>
              <p className="text-sm text-[#6E5F7E] leading-relaxed">{currentBody}</p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => speakText(`${currentTitle}. ${currentBody}`, stepIdx)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold cursor-pointer ${
                  speakingIdx === stepIdx
                    ? 'bg-[#6F53C4] text-white'
                    : 'bg-white border border-[#DFD2FA] text-[#5B41A8]'
                }`}
              >
                {speakingIdx === stepIdx ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                {speakingIdx === stepIdx
                  ? guideLang === 'hi' ? 'आवाज़ रोकें' : 'Stop Voice'
                  : guideLang === 'hi' ? 'सुनें (आवाज़ में)' : 'Listen'}
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={stepIdx === 0}
                  onClick={() => {
                    stopSpeech();
                    setStepIdx((i) => Math.max(0, i - 1));
                  }}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-white border border-[#EFE4EE] text-xs font-bold text-[#493B59] disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  {guideLang === 'hi' ? 'पिछला' : 'Back'}
                </button>
                <span className="text-xs font-mono font-bold text-[#6E5F7E]">
                  {stepIdx + 1} / {GUIDE_ITEMS.length}
                </span>
                <button
                  type="button"
                  disabled={stepIdx === GUIDE_ITEMS.length - 1}
                  onClick={() => {
                    stopSpeech();
                    setStepIdx((i) => Math.min(GUIDE_ITEMS.length - 1, i + 1));
                  }}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full pastel-btn-primary text-xs font-bold disabled:opacity-40 cursor-pointer"
                >
                  {guideLang === 'hi' ? 'अगला' : 'Next'}
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {viewMode === 'all' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {GUIDE_ITEMS.map((item, idx) => {
              const Icon = item.icon;
              const title = guideLang === 'hi' ? item.hiTitle : item.enTitle;
              const body = guideLang === 'hi' ? item.hiSteps : item.enSteps;
              const isSpeaking = speakingIdx === idx;
              return (
                <div key={item.enTitle} className="rounded-2xl border border-[#EFE4EE] bg-[#FAF7FC] overflow-hidden flex flex-col justify-between">
                  <img src={item.image} alt={title} className="w-full h-28 object-cover" />
                  <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                    <div className="space-y-1">
                      <p className="font-display text-xs font-bold text-[#493B59] flex items-center gap-1.5">
                        <Icon className="w-3.5 h-3.5 text-[#6F53C4] shrink-0" />
                        {title}
                      </p>
                      <p className="text-[11px] text-[#6E5F7E] leading-relaxed">{body}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => speakText(`${title}. ${body}`, idx)}
                      className={`w-fit inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                        isSpeaking
                          ? 'bg-[#6F53C4] text-white'
                          : 'bg-white border border-[#E5DCE9] text-[#5B41A8]'
                      }`}
                    >
                      {isSpeaking ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                      {isSpeaking
                        ? guideLang === 'hi' ? 'रोकें' : 'Stop'
                        : guideLang === 'hi' ? 'सुनें' : 'Listen'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="rounded-2xl bg-[#EEFAF3] border border-[#C6EBD7] p-3.5 flex items-center gap-2 text-xs font-semibold text-[#1E5C41]">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          {guideLang === 'hi'
            ? 'तत्काल खतरे में हमेशा सबसे पहले 112 या 181 पर कॉल करें।'
            : 'In immediate danger, always call 112 / 911 / 181 first.'}
        </div>
      </div>
    </div>
  );
};
