import React, { useState } from 'react';
import {
  AlertOctagon,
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
    enTitle: '1. Tap Red SOS for Help',
    hiTitle: '1. मदद के लिए लाल SOS दबाएं',
    enSteps: 'Tap the big red SOS button. Your camera, mic, flash (in dark), and location turn on automatically and show 3 safe exit paths.',
    hiSteps: 'बड़ा लाल SOS बटन दबाएं। कैमरा, माइक, अंधेरे में फ्लैश और लोकेशन अपने आप चालू हो जाते हैं और 3 सुरक्षित रास्ते दिखते हैं।',
  },
  {
    icon: Mic,
    image: MEDIA_ASSETS.voiceGuardConcept,
    enTitle: '2. Say "Help" or Shake Phone',
    hiTitle: '2. "Help" बोलें या फोन हिलाएं',
    enSteps: 'Turn on Voice SOS and say "Help" or "Bachao". Or enable Shake-to-SOS to send help just by shaking your phone.',
    hiSteps: 'Voice SOS चालू करें और "Help" या "बचाओ" बोलें। या Shake-to-SOS से सिर्फ फोन हिलाकर मदद भेजें।',
  },
  {
    icon: Navigation,
    image: MEDIA_ASSETS.onboardingJourney,
    enTitle: '3. Pick Safe Road & Check In',
    hiTitle: '3. सुरक्षित रास्ता चुनें',
    enSteps: 'SafeRoute shows well-lit roads with good mobile network. When your trip ends, tap "Yes, I Reached Safely".',
    hiSteps: 'SafeRoute पर रोशनी और अच्छे नेटवर्क वाला रास्ता चुनें। पहुँचने के बाद "हाँ, मैं सुरक्षित पहुँच गई" दबाएं।',
  },
  {
    icon: Hospital,
    image: MEDIA_ASSETS.campusWalkway,
    enTitle: '4. Find Hospital, Medical, Toilet & Police',
    hiTitle: '4. पास का अस्पताल, मेडिकल, शौचालय और पुलिस',
    enSteps: 'See the closest Hospital, Medical store, Public Toilet, and Police Station on Home or SafeSpot and tap to call or open Maps.',
    hiSteps: 'होम स्क्रीन पर सबसे पास का अस्पताल, मेडिकल, पब्लिक टॉयलेट और पुलिस स्टेशन देखें और एक टैप में कॉल या मैप खोलें।',
  },
  {
    icon: MessageCircle,
    image: MEDIA_ASSETS.heroCommute,
    enTitle: '5. Chat or Send Voice to Parents',
    hiTitle: '5. माता-पिता से चैट या रिकॉर्ड आवाज़ भेजें',
    enSteps: 'Chat with parents, send the red "I don’t feel safe" button, or record your own voice. If person #1 misses it, it goes to person #2.',
    hiSteps: 'माता-पिता से चैट करें, लाल ज़रूरी संदेश दबाएं, या अपनी आवाज़ रिकॉर्ड करके भेजें। पहला व्यक्ति न देखे तो दूसरा व्यक्ति अलर्ट पाता है।',
  },
  {
    icon: PhoneCall,
    image: MEDIA_ASSETS.userAvatar,
    enTitle: '6. Fake Call & Ambulance (108)',
    hiTitle: '6. नकली कॉल और एम्बुलेंस (108)',
    enSteps: 'Tap Fake Call to make your phone ring and speak so you can walk away safely. Tap Ambulance (108) for medical help.',
    hiSteps: 'किसी भी जगह से सुरक्षित निकलने के लिए Fake Call दबाएं—फोन असली कॉल की तरह बजेगा। मेडिकल मदद के लिए 108 दबाएं।',
  },
  {
    icon: QrCode,
    image: MEDIA_ASSETS.splashShield,
    enTitle: '7. Works Offline & Emergency QR',
    hiTitle: '7. बिना इंटरनेट SOS और इमरजेंसी QR',
    enSteps: 'Without internet, SOS saves in Offline Queue and syncs later. Anyone can scan your Emergency QR if you are unconscious.',
    hiSteps: 'इंटरनेट न होने पर भी SOS सेव रहता है। बेहोशी में कोई भी आपका Emergency QR स्कैन करके घर का पता और नंबर देख सकता है।',
  },
  {
    icon: Compass,
    image: MEDIA_ASSETS.voiceGuardConcept,
    enTitle: '8. Voice Assist & Simple Mode',
    hiTitle: '8. आवाज़ सहायता और सरल मोड',
    enSteps: 'Turn on Voice Assist to hear every button name. Turn on Simple Mode in Settings for extra-large, easy buttons.',
    hiSteps: 'हर बटन का नाम सुनने के लिए Voice Assist चालू करें। बड़े और आसान बटनों के लिए Settings में Simple Mode चालू करें।',
  },
];

export const AboutAppModal: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const { language } = useApp();
  const [guideLang, setGuideLang] = useState<'en' | 'hi'>(language);
  const [stepIdx, setStepIdx] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const [speakingIdx, setSpeakingIdx] = useState<number | 'all' | null>(null);

  if (!open) return null;

  const stopSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingIdx(null);
  };

  const speakText = (text: string, idx: number | 'all') => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speakingIdx === idx) {
      stopSpeech();
      return;
    }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = guideLang === 'hi' ? 'hi-IN' : 'en-IN';
    u.rate = 0.95;
    u.onend = () => setSpeakingIdx(null);
    setSpeakingIdx(idx);
    window.speechSynthesis.speak(u);
  };

  const current = GUIDE_ITEMS[stepIdx] || GUIDE_ITEMS[0];
  const CurrentIcon = current.icon;
  const currentTitle = guideLang === 'hi' ? current.hiTitle : current.enTitle;
  const currentBody = guideLang === 'hi' ? current.hiSteps : current.enSteps;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-[30px] bg-white border border-[#EFE4EE] shadow-2xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#F3EEFF] text-[#6F53C4] flex items-center justify-center shrink-0">
              <Info className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#6F53C4]">
                {guideLang === 'hi' ? 'आसान वीडियो/फोटो गाइड' : 'Simple Visual Guide'}
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#493B59]">
                {guideLang === 'hi' ? 'SafeCircle कैसे चलाएं' : 'How to Use SafeCircle'}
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
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              className="px-3 py-1.5 rounded-full bg-[#FAF7FC] border border-[#EFE4EE] text-xs font-bold text-[#493B59] cursor-pointer"
            >
              {showAll
                ? guideLang === 'hi' ? '1-एक करके देखें' : 'Step View'
                : guideLang === 'hi' ? 'सभी 8 देखें' : 'View All 8'}
            </button>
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

        {!showAll ? (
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
        ) : (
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
