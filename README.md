# SAFECIRCLE – Smart Women Safety Ecosystem

A full-stack, mobile-first AI-powered women safety platform combining **SafeRoute** weighted navigation estimates, **SafeCircle** live journey check-ins, **SafeSpot** nearby assistance discovery, **CampusShield** campus reporting, **VoiceGuard** on-device acoustic monitoring, an **offline emergency retry queue**, a **Gemini-powered AI Safety Assistant**, and a **role-based Admin Dashboard**.

---

## System Architecture

![SafeCircle Architecture](ayush-aj-16-safecircle-diagram.png)

## Architecture Overview

| Layer | Implementation in Repository |
| --- | --- |
| **Web App & Admin Console** | React 19, TypeScript, Tailwind CSS v4 (dark & light themes), Lucide icons, Recharts analytics |
| **Backend API** | Node.js + Express (`server.ts`), Zod validation, server-side Gemini Interactions API (`gemini-helium`) |
| **Database & Auth** | Firebase Authentication (Google Sign-In) + Cloud Firestore with hardened rules (`firestore.rules`) |
| **Maps & Routing** | `@vis.gl/react-google-maps` (`AdvancedMarker`, Routes/Polyline overlays, `DEMO_MAP_ID`, offline coordinate plot fallback), Haversine distance, Dijkstra weighted corridor scoring (`src/lib/safetyMath.ts`) |
| **On-Device Audio & SOS** | Browser Web Audio API distress detector prototype (`src/lib/audioEngine.ts`), configurable alarm/vibration/silent response, DeviceMotion Shake-to-SOS, Fake Call screen |
| **SOS Live Media & Auto-Flash** | Automatic front & rear camera video, microphone capture, live GPS + timestamp overlay, and dark-area auto-flash/torch (`src/lib/sosMediaEngine.ts`, `src/screens/DashboardAndSos.tsx`) |
| **SafeRoute Network & Comparison** | Side-by-side safest route comparison with `Online` / `Available` / `Offline` network status ahead, destination ETA, and network-preferred routing (`src/lib/safetyMath.ts`, `src/screens/NavigationScreens.tsx`) |
| **Parent Alerts, Chat & Read Receipts** | Automated Guardian alerts for `<10%` battery, location off/loss, and 12h inactivity; two-way User ↔ Parent chat with read receipts and highlighted preloaded urgent location message (`src/context/AppContext.tsx`, `src/screens/GuardianScreens.tsx`) |
| **Nearby Essentials & SafeSpot** | Nearest Hospital, Medical/Pharmacy, Public Toilet/Washroom, and Police Station finder by active GPS coordinates (`src/screens/DashboardAndSos.tsx`, `src/screens/NavigationScreens.tsx`) |
| **Journey Arrival Check & Reviews** | "Have you reached safely?" confirmation after journey completion (`src/screens/NavigationScreens.tsx`) and 1–5 star community corridor reviews (`src/screens/SafetyModulesScreens.tsx`) |
| **Accessibility & Bilingual UI** | Session-enabled **Voice Touch Assist** (`speechSynthesis` on touch/focus for low-vision users) and English / Hindi (`EN / हिं`) language switcher (`src/lib/i18n.ts`, `src/App.tsx`) |
| **Offline Queue** | `localStorage` emergency retry queue + `sms:` URI fallback builder (`src/lib/offlineQueue.ts`) |
| **Native Companion Blueprints** | Kotlin Android foreground service (`native/android/SafeCircleForegroundService.kt`) and React Native + TFLite integration module (`native/react-native/voiceGuardTflite.ts`) |

---

## Environment Variables

Copy `.env.example` and configure runtime secrets (never commit real API keys):

- `GEMINI_API_KEY`: Server-side Gemini API key for `/api/ai/safety-assistant`.
- `VITE_GOOGLE_MAPS_API_KEY`: Browser-scoped Google Maps Platform API key (restricted by HTTP referrer and enabled APIs).
- `APP_URL`: Deployment URL.
- `ADMIN_EMAIL` (optional): Verified admin email configuration.

---

## Database Collections & Security Rules

All 14 Firestore collections are documented in `firebase-blueprint.json` and protected in `firestore.rules`:

`users`, `trusted_contacts`, `journeys`, `emergency_alerts`, `safety_reports`, `safe_places`, `unsafe_zones`, `campus_profiles`, `campus_incidents`, `volunteers`, `emergency_history`, `notifications`, `evidence_records`, `admin_users`.

Rules are linted via:
```bash
npm run lint:rules
```

See `security_spec.md` and `firestore.rules.test.ts` for the Dirty Dozen adversarial test matrix.

> Please review and harden `firestore.rules` before sharing the application broadly or handling real emergency traffic.

---

## Running Locally

```bash
npm install
npm run dev      # Starts Express + Vite dev server on http://localhost:3000
npm run build    # Production Vite build
npm run lint     # TypeScript check
```

---

## Important Honest Limitations & Safety Disclosures

1. **Safety Scores Are Estimates**: SafeRoute scores are algorithmic estimates computed from available lighting, foot-activity, verified hub, and incident report data. No route is guaranteed to be safe.
2. **Offline / Cellular / Bluetooth Behavior**:
   - GPS positioning can function without mobile data on hardware receivers.
   - SMS fallback requires active cellular service; the web app opens a pre-filled `sms:` draft and never claims delivery was confirmed unless verified by the device/carrier.
   - Bluetooth emergency relay requires physical compatible Android/iOS devices running the native relay protocol.
3. **Background Audio & Permissions**: Continuous background microphone monitoring and wake-locks are restricted by Android/iOS OS policies and require native foreground service permissions (see `native/android/SafeCircleForegroundService.kt`).
4. **Demo Mode Data**: Sample safe spots, unsafe zones, campus tickets, and analytics series shown before live records are populated are clearly labeled as demo reference data.
5. **Emergency Services**: Always contact local emergency numbers (`112` / `911` / `181`) directly when in immediate danger.

## 📸 SafeCircle Screenshots

### Login
![Login](Screenshots/loginpage.png)

### Home Dashboard
![Home](Screenshots/homepage.png)

### After Login
![Dashboard](Screenshots/afterlogin.png)

### Guardian Mode
![Guardian](Screenshots/guardian.png)

### AI Chatbot
![AI Chatbot](Screenshots/ai%20chatboat%20feature.png)

### AI Audio
![AI Audio](Screenshots/ai%20audio.png)

### Fake Call
![Fake Call](Screenshots/fakecall.png)

### Nearby Hospitals
![Nearby Hospitals](Screenshots/nearby%20hospital.png)

### Additional Features
![Other Features](Screenshots/otherfeature.png)

### Preloaded Messages
![Messages](Screenshots/preloaded%20messages.png)

### Settings
![Settings](Screenshots/setting.png)