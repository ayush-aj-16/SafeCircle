export type ScreenId =
  | 'splash'
  | 'onboarding'
  | 'login'
  | 'register'
  | 'dashboard'
  | 'sos'
  | 'saferoute'
  | 'safecircle'
  | 'safespot'
  | 'campus'
  | 'voiceguard'
  | 'contacts'
  | 'community'
  | 'report'
  | 'evidence'
  | 'assistant'
  | 'history'
  | 'profile'
  | 'privacy'
  | 'battery'
  | 'admin_login'
  | 'admin_dashboard'
  | 'admin_users'
  | 'admin_emergencies'
  | 'admin_analytics'
  | 'guardian_login'
  | 'guardian_dashboard';

export type UserRole = 'user' | 'student' | 'guardian' | 'volunteer' | 'campus_security' | 'admin';
export type PhoneResponseMode = 'vibration' | 'alarm' | 'both' | 'silent';
export type LowBatterySetting = 'auto' | 'always' | 'off';
export type OperationalMode = 'online' | 'offline' | 'low_power';

export interface UserProfileData {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  homeAddress?: string;
  role: UserRole;
  accountStatus: 'active' | 'suspended';
  safeWord: string;
  bloodGroup: string;
  weightKg?: string;
  medicalNotes: string;
  sosPhoneResponse: PhoneResponseMode;
  voiceGuardEnabled: boolean;
  shakeSosEnabled: boolean;
  lowBatteryMode: LowBatterySetting;
  micConsentGranted: boolean;
  locationConsentGranted: boolean;
  backgroundLocationConsent: boolean;
  nearbyAlertOptIn: boolean;
  shareExactLocationOnlyWithContacts: boolean;
  escalationMinutes: number;
  themePreference: 'dark' | 'light';
}

export interface TrustedContactItem {
  id: string;
  ownerId: string;
  name: string;
  relationship: string;
  phone: string;
  email?: string;
  priority: number;
  smsFallbackEnabled: boolean;
}

export interface JourneyItem {
  id: string;
  ownerId: string;
  originLabel: string;
  destinationLabel: string;
  originLat: number;
  originLng: number;
  destLat: number;
  destLng: number;
  currentLat: number;
  currentLng: number;
  etaMinutes: number;
  etaSecondsTotal?: number;
  etaRemainingSeconds?: number;
  etaDeadlineIso?: string;
  safetyCheckPromptedAtIso?: string;
  checkInIntervalMinutes: number;
  progressPercent: number;
  status: 'active' | 'checkin_overdue' | 'escalated' | 'completed' | 'cancelled';
  routeSafetyEstimate: number;
  contactIds: string[];
  startedAtIso: string;
}

export interface EmergencyAlertItem {
  id: string;
  ownerId: string;
  ownerLabel?: string;
  triggerType: 'manual_sos' | 'voiceguard_ai' | 'shake_sos' | 'voice_command' | 'missed_checkin' | 'campus_sos';
  status: 'active' | 'acknowledged' | 'resolved' | 'cancelled_false_positive' | 'queued_offline';
  phoneResponse: PhoneResponseMode;
  lat: number;
  lng: number;
  radiusMeters: number;
  confidence?: number;
  detectedClass?: string;
  deliveryMode: 'online_cloud' | 'offline_local_queue' | 'sms_fallback_pending' | 'bluetooth_relay_attempted';
  notes?: string;
  createdAtIso: string;
}

export interface SafetyReportItem {
  id: string;
  ownerId: string;
  title: string;
  category: 'poor_lighting' | 'harassment' | 'isolated_area' | 'suspicious_activity' | 'unsafe_transit' | 'infrastructure';
  severity: 'low' | 'medium' | 'high';
  description: string;
  locationLabel: string;
  lat: number;
  lng: number;
  anonymous: boolean;
  moderationStatus: 'pending' | 'verified' | 'rejected';
  createdAtIso: string;
}

export interface SafePlaceItem {
  id: string;
  ownerId: string;
  name: string;
  type: 'police' | 'hospital' | 'assistance_point' | 'safe_establishment' | 'campus_helpdesk';
  address: string;
  phone: string;
  hours: string;
  lat: number;
  lng: number;
  verificationStatus: 'pending' | 'verified' | 'rejected';
}

export interface UnsafeZoneItem {
  id: string;
  label: string;
  riskLevel: 'low' | 'medium' | 'high';
  lightingScore: number;
  activityScore: number;
  lat: number;
  lng: number;
  radiusMeters: number;
  notes: string;
}

export interface CampusIncidentItem {
  id: string;
  ownerId: string;
  ticketCode: string;
  zone: string;
  category: 'lighting' | 'stalking' | 'harassment' | 'trespassing' | 'infrastructure' | 'other';
  severity: 'low' | 'medium' | 'high';
  summary: string;
  lat: number;
  lng: number;
  status: 'submitted' | 'investigating' | 'resolved' | 'closed';
  createdAtIso: string;
}

export interface VolunteerItem {
  id: string;
  ownerId: string;
  displayName: string;
  area: string;
  availability: 'daytime' | 'evening' | 'overnight' | 'flexible';
  verificationStatus: 'pending' | 'verified' | 'rejected';
  optedInRadiusMeters: number;
}

export interface EmergencyHistoryItem {
  id: string;
  ownerId: string;
  eventType: 'sos' | 'voiceguard' | 'journey' | 'report' | 'fake_call' | 'evidence';
  title: string;
  deliveryStatus: 'delivered' | 'queued_offline' | 'sms_fallback_attempted' | 'cancelled' | 'logged_local';
  locationSummary: string;
  createdAtIso: string;
}

export interface NotificationItem {
  id: string;
  recipientId: string;
  kind: 'nearby_distress' | 'checkin_reminder' | 'report_update' | 'system';
  title: string;
  body: string;
  approxDistanceMeters?: number;
  read: boolean;
  responseAction: 'none' | 'can_help' | 'dismissed';
  createdAtIso: string;
}

export interface EvidenceRecordItem {
  id: string;
  ownerId: string;
  label: string;
  mediaType: 'audio' | 'video' | 'note' | 'photo';
  durationSeconds: number;
  storageLocation: 'device_local_only' | 'encrypted_vault_pending';
  lat: number;
  lng: number;
  sha256Preview: string;
  sharedWithContacts: boolean;
  createdAtIso: string;
}

export interface AdminUserDirectoryRow {
  uid: string;
  displayName: string;
  email: string;
  role: UserRole;
  accountStatus: 'active' | 'suspended';
  volunteerStatus?: 'pending' | 'verified' | 'rejected';
  lastSeenLabel: string;
}

export interface FakeCallConfig {
  active: boolean;
  callerName: string;
  callerLabel: string;
  delaySeconds: number;
  ringing: boolean;
  connected: boolean;
}

export interface GuardianLinkItem {
  id: string;
  inviteCode: string;
  wardUid: string;
  wardDisplayName: string;
  wardPhone?: string;
  guardianUid: string;
  guardianName?: string;
  guardianEmail?: string;
  status: 'pending' | 'active' | 'revoked';
  shareLocation: boolean;
  sharePhoneStatus: boolean;
  shareAlerts: boolean;
  lastLat: number;
  lastLng: number;
  lastAccuracyMeters: number;
  lastLocationSource: 'gps' | 'demo_reference';
  lastLocationLabel: string;
  batteryPercent: number;
  batteryCharging: boolean;
  networkStatus: OperationalMode;
  voiceGuardActive: boolean;
  activeJourneyStatus: 'none' | 'active' | 'checkin_overdue' | 'escalated' | 'completed';
  activeJourneyDestination: string;
  activeJourneyEtaMinutes: number;
  activeJourneyProgress: number;
  activeAlertStatus: 'none' | 'active' | 'acknowledged' | 'queued_offline';
  activeAlertTrigger: string;
  updatedAtIso: string;
  createdAtIso: string;
}

export type ParentAlertTrigger = 'low_battery_10' | 'location_lost' | 'inactivity_12h' | 'manual';

export interface ParentMessageItem {
  id: string;
  trigger: ParentAlertTrigger;
  title: string;
  body: string;
  createdAtIso: string;
  deliveryStatus: 'sent' | 'queued_offline';
  readByParent: boolean;
  readAtIso?: string;
  readByGuardianName?: string;
}

export interface FamilyChatMessage {
  id: string;
  sender: 'user' | 'parent';
  senderName: string;
  text: string;
  audioDataUrl?: string;
  audioDurationSeconds?: number;
  imageDataUrl?: string;
  vehiclePlate?: string;
  createdAtIso: string;
  readByRecipient: boolean;
  readAtIso?: string;
}

export interface SavedEmergencyAudio {
  dataUrl: string;
  durationSeconds: number;
  recordedAtIso: string;
}

export interface ContactEscalationRecipient {
  contactId: string;
  name: string;
  phone: string;
  priority: number;
  status: 'pending' | 'accepted' | 'timed_out' | 'queued';
  sentAtIso?: string;
}

export interface ContactEscalationState {
  active: boolean;
  completed: boolean;
  acceptedBy?: string;
  message: string;
  currentIndex: number;
  recipients: ContactEscalationRecipient[];
  timeoutSeconds: number;
  remainingSeconds: number;
}

export interface AppFeedbackItem {
  id: string;
  ownerId: string;
  authorName: string;
  kind: 'feedback' | 'complaint';
  category: 'safety_feature' | 'bug' | 'ui_ux' | 'performance' | 'other';
  rating: number;
  subject: string;
  message: string;
  createdAtIso: string;
}


