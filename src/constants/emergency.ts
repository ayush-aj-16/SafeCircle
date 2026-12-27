/**
 * Metadata for an Indian emergency helpline number.
 */
export interface EmergencyHelpline {
  id: string;
  number: string;
  label: string;
  description: string;
  telHref: string;
  category: 'national' | 'police' | 'medical' | 'women' | 'child';
}

/**
 * Typed Indian emergency helpline directory for one-tap dialing and fallback SMS/QR displays.
 */
export const INDIAN_EMERGENCY_HELPLINES: readonly EmergencyHelpline[] = [
  {
    id: 'national_emergency',
    number: '112',
    label: 'National Emergency',
    description: 'Single pan-India emergency response number (Police, Fire, Medical).',
    telHref: 'tel:112',
    category: 'national',
  },
  {
    id: 'police',
    number: '100',
    label: 'Police Control Room',
    description: 'Direct police emergency dispatch.',
    telHref: 'tel:100',
    category: 'police',
  },
  {
    id: 'ambulance',
    number: '108',
    label: 'Ambulance / Medical',
    description: '24x7 emergency medical and ambulance response.',
    telHref: 'tel:108',
    category: 'medical',
  },
  {
    id: 'women_helpline_181',
    number: '181',
    label: 'Women Helpline (181)',
    description: '24-hour toll-free helpline for women in distress.',
    telHref: 'tel:181',
    category: 'women',
  },
  {
    id: 'women_helpline_1091',
    number: '1091',
    label: 'Women Police Helpline (1091)',
    description: 'Dedicated police helpline for women safety.',
    telHref: 'tel:1091',
    category: 'women',
  },
  {
    id: 'childline',
    number: '1098',
    label: 'Childline (1098)',
    description: '24x7 emergency outreach service for children in need.',
    telHref: 'tel:1098',
    category: 'child',
  },
] as const;

/**
 * Quick-lookup map of Indian emergency helpline numbers by key.
 */
export const EMERGENCY_NUMBERS = {
  NATIONAL_EMERGENCY: '112',
  POLICE: '100',
  AMBULANCE: '108',
  WOMEN_HELPLINE: '181',
  WOMEN_POLICE: '1091',
  CHILDLINE: '1098',
} as const;

/**
 * Default SOS alert configuration used to prevent accidental triggers and standardize dispatch.
 */
export const DEFAULT_SOS_SETTINGS = {
  countdownSeconds: 10,
  urgentBeepThresholdSeconds: 3,
  alertRadiusMeters: 1000,
  contactEscalationTimeoutSeconds: 45,
  defaultPhoneResponse: 'both' as const,
  lowBatteryAlertThresholdPercent: 10,
  inactivityAlertHours: 12,
  preloadedSosMessage:
    "I don't feel safe right now and need your help. Please call me as soon as you receive this.",
} as const;

/**
 * Standardized app-level status labels for connectivity, SOS alerts, and journeys.
 */
export const APP_STATUS_LABELS = {
  connectivity: {
    online: 'Online — Live protection active',
    offline: 'Offline — Alerts queued locally',
    reconnecting: 'Reconnecting to SafeCircle...',
  },
  sos: {
    countdown: 'SOS countdown active',
    active: 'SOS Alert Active',
    acknowledged: 'Acknowledged by Guardian',
    resolved: 'Marked Safe / Resolved',
    cancelledFalsePositive: 'Cancelled (Accidental Trigger)',
    queuedOffline: 'Queued Offline — Waiting for Signal',
  },
  journey: {
    active: 'SafeCircle Journey Active',
    checkinOverdue: 'Check-In Overdue',
    escalated: 'Escalated to Trusted Contacts',
    completed: 'Arrived Safely',
    cancelled: 'Journey Cancelled',
  },
} as const;
