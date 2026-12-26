import React from 'react';

export const SparkleIcon: React.FC<{ className?: string; color?: string }> = ({
  className = 'w-4 h-4',
  color = 'currentColor',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 2.5C12.9 7.8 16.2 11.1 21.5 12C16.2 12.9 12.9 16.2 12 21.5C11.1 16.2 7.8 12.9 2.5 12C7.8 11.1 11.1 7.8 12 2.5Z"
      fill={color}
    />
  </svg>
);

export const CuteHeart: React.FC<{ className?: string; color?: string }> = ({
  className = 'w-4 h-4',
  color = '#F28FB1',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 20.4C11.5 20.4 3.5 15.2 3.5 9.1C3.5 6.2 5.8 4 8.5 4C10.2 4 11.4 4.9 12 6C12.6 4.9 13.8 4 15.5 4C18.2 4 20.5 6.2 20.5 9.1C20.5 15.2 12.5 20.4 12 20.4Z"
      fill={color}
    />
  </svg>
);

export const SoftCloud: React.FC<{ className?: string; color?: string }> = ({
  className = 'w-20 h-10',
  color = '#FFFFFF',
}) => (
  <svg viewBox="0 0 100 50" fill="none" className={className} aria-hidden="true">
    <path
      d="M22 44H78C86.8 44 94 37.3 94 29C94 21.4 88 15.2 80.3 14.2C77.5 6.5 70 1 61 1C52.9 1 45.9 5.5 42.5 12.1C40.7 11.4 38.7 11 36.6 11C28 11 21 17.5 20.1 25.8C12.1 26.8 6 33.1 6 40.5C6 42.5 13 44 22 44Z"
      fill={color}
    />
  </svg>
);

/**
 * Ambient pastel background gradients with soft layered light blooms.
 * Rendered pointer-events-none behind app content.
 */
export const PastelBackdrop: React.FC = () => (
  <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none" aria-hidden="true">
    <div
      className="absolute -top-32 -left-24 w-[32rem] h-[32rem] rounded-full blur-[90px] opacity-85"
      style={{ background: 'var(--sc-blob-1)' }}
    />
    <div
      className="absolute top-[12%] -right-32 w-[34rem] h-[34rem] rounded-full blur-[95px] opacity-80"
      style={{ background: 'var(--sc-blob-2)' }}
    />
    <div
      className="absolute -bottom-28 left-[18%] w-[30rem] h-[30rem] rounded-full blur-[90px] opacity-75"
      style={{ background: 'var(--sc-blob-3)' }}
    />
    <div
      className="absolute top-[48%] -left-24 w-[24rem] h-[24rem] rounded-full blur-[85px] opacity-65"
      style={{ background: 'var(--sc-blob-5)' }}
    />
    <div
      className="absolute -bottom-20 -right-12 w-[28rem] h-[28rem] rounded-full blur-[90px] opacity-70"
      style={{ background: 'var(--sc-blob-4)' }}
    />
  </div>
);

/**
 * Tactile matte-3D-clay-inspired pastel icon container.
 */
export const PastelIconOrb: React.FC<{
  tone: 'blush' | 'blue' | 'mint' | 'lavender' | 'butter' | 'peach' | 'sos';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
  className?: string;
}> = ({ tone, size = 'md', children, className = '' }) => {
  const toneClasses: Record<typeof tone, string> = {
    blush:
      'bg-gradient-to-br from-[#FFF4F9] via-[#FFE2EF] to-[#F7C6DC] text-[#B83B6F] border border-white/80 shadow-[inset_0_2px_4px_rgba(255,255,255,0.95),0_8px_18px_-6px_rgba(229,122,167,0.42)]',
    blue:
      'bg-gradient-to-br from-[#F4FAFF] via-[#DCEEFF] to-[#BEDCFF] text-[#2F64BA] border border-white/80 shadow-[inset_0_2px_4px_rgba(255,255,255,0.95),0_8px_18px_-6px_rgba(98,155,232,0.4)]',
    mint:
      'bg-gradient-to-br from-[#F3FDF7] via-[#D8F6E5] to-[#B7EBD0] text-[#237A55] border border-white/80 shadow-[inset_0_2px_4px_rgba(255,255,255,0.95),0_8px_18px_-6px_rgba(78,186,136,0.4)]',
    lavender:
      'bg-gradient-to-br from-[#FAF6FF] via-[#EAE0FF] to-[#D4C0FF] text-[#6646BF] border border-white/80 shadow-[inset_0_2px_4px_rgba(255,255,255,0.95),0_8px_18px_-6px_rgba(143,108,224,0.42)]',
    butter:
      'bg-gradient-to-br from-[#FFFCF2] via-[#FFEFCC] to-[#FFDEA3] text-[#9E6716] border border-white/80 shadow-[inset_0_2px_4px_rgba(255,255,255,0.95),0_8px_18px_-6px_rgba(232,175,78,0.4)]',
    peach:
      'bg-gradient-to-br from-[#FFF6F3] via-[#FFE0D7] to-[#FFC2B5] text-[#B84737] border border-white/80 shadow-[inset_0_2px_4px_rgba(255,255,255,0.95),0_8px_18px_-6px_rgba(235,134,116,0.4)]',
    sos:
      'bg-gradient-to-br from-[#FF859D] to-[#E53E60] text-white border border-white/40 shadow-[inset_0_2px_5px_rgba(255,255,255,0.5),0_10px_20px_-6px_rgba(235,74,106,0.52)]',
  };
  const sizeClasses: Record<typeof size, string> = {
    sm: 'w-9 h-9 rounded-2xl',
    md: 'w-11 h-11 rounded-[18px]',
    lg: 'w-14 h-14 rounded-[22px]',
  };
  return (
    <div
      className={`inline-flex items-center justify-center shrink-0 ${sizeClasses[size]} ${toneClasses[tone]} ${className}`}
    >
      {children}
    </div>
  );
};

export const PastelEmptyState: React.FC<{
  title: string;
  description: string;
  icon: React.ReactNode;
  action?: React.ReactNode;
}> = ({ title, description, icon, action }) => (
  <div className="rounded-[28px] bg-gradient-to-br from-[#FFF9FC] via-[#FFFFFF] to-[#F3EEFF]/80 border-2 border-white p-8 text-center flex flex-col items-center gap-3 shadow-[0_12px_28px_-14px_rgba(116,86,201,0.18)]">
    <PastelIconOrb tone="lavender" size="lg">
      {icon}
    </PastelIconOrb>
    <h3 className="font-display text-lg font-semibold text-[#493B59]">{title}</h3>
    <p className="text-sm text-[#6E5F7E] max-w-sm leading-relaxed">{description}</p>
    {action && <div className="pt-1">{action}</div>}
  </div>
);

export const PastelShieldBrand: React.FC<{ size?: 'sm' | 'md'; src: string }> = ({
  size = 'sm',
  src,
}) => (
  <div
    className={`rounded-[14px] bg-gradient-to-br from-[#FFF9F4] via-[#FDE8F2] to-[#ECE2FF] border-2 border-white shadow-[0_8px_18px_-6px_rgba(143,108,224,0.34)] overflow-hidden shrink-0 ${
      size === 'sm' ? 'w-9 h-9' : 'w-12 h-12 rounded-[18px]'
    }`}
  >
    <img
      src={src}
      alt="SafeCircle"
      referrerPolicy="no-referrer"
      className="w-full h-full object-cover scale-110"
    />
  </div>
);

/* Bespoke soft hand-drawn & pastel vector storytelling illustrations for secondary modules */

export const RouteRibbonIllustration: React.FC<{ className?: string }> = ({
  className = 'w-full h-full',
}) => (
  <svg viewBox="0 0 360 150" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="rr-bg" x1="0" y1="0" x2="360" y2="150" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#E6F7EE" />
        <stop offset="52%" stopColor="#E8F3FF" />
        <stop offset="100%" stopColor="#F3EBFF" />
      </linearGradient>
      <linearGradient id="rr-path" x1="20" y1="120" x2="335" y2="30" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#65C79C" />
        <stop offset="52%" stopColor="#77B1F2" />
        <stop offset="100%" stopColor="#9C7EE8" />
      </linearGradient>
    </defs>
    <rect width="360" height="150" rx="22" fill="url(#rr-bg)" />
    <circle cx="52" cy="36" r="24" fill="#FFF3DC" opacity="0.85" />
    <circle cx="308" cy="116" r="34" fill="#FDE8F2" opacity="0.72" />
    <ellipse cx="185" cy="126" rx="126" ry="20" fill="#FFFFFF" opacity="0.65" />
    <path
      d="M 28 116 C 85 112, 92 48, 165 68 C 228 86, 240 28, 326 42"
      stroke="#FFFFFF"
      strokeWidth="16"
      strokeLinecap="round"
    />
    <path
      d="M 28 116 C 85 112, 92 48, 165 68 C 228 86, 240 28, 326 42"
      stroke="url(#rr-path)"
      strokeWidth="6"
      strokeLinecap="round"
      strokeDasharray="1 0"
    />
    <circle cx="28" cy="116" r="10" fill="#FFFFFF" />
    <circle cx="28" cy="116" r="6" fill="#49BA89" />
    <circle cx="165" cy="68" r="9" fill="#FFFFFF" />
    <circle cx="165" cy="68" r="5" fill="#6AA8F0" />
    {/* Soft sculpted pin */}
    <path
      d="M 326 16 C 315 16, 308 24, 308 33 C 308 45, 326 57, 326 57 C 326 57, 344 45, 344 33 C 344 24, 337 16, 326 16 Z"
      fill="#F26B8A"
      stroke="#FFFFFF"
      strokeWidth="2.5"
    />
    <circle cx="326" cy="32" r="5.5" fill="#FFF8FA" />
    {/* Little glowing street lamps */}
    <circle cx="110" cy="48" r="9" fill="#FFE6B3" opacity="0.55" />
    <circle cx="110" cy="48" r="3.5" fill="#FFF9EC" />
    <circle cx="242" cy="42" r="9" fill="#FFE6B3" opacity="0.55" />
    <circle cx="242" cy="42" r="3.5" fill="#FFF9EC" />
    {/* Delicate rounded pastel foliage */}
    <circle cx="72" cy="108" r="13" fill="#BFEAD3" />
    <circle cx="88" cy="114" r="10" fill="#D5F4E2" />
    <circle cx="272" cy="96" r="15" fill="#C9E2FF" />
    <circle cx="288" cy="104" r="11" fill="#E3D7FF" />
  </svg>
);

export const JourneyCompassIllustration: React.FC<{ className?: string }> = ({
  className = 'w-24 h-24',
}) => (
  <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
    <circle cx="60" cy="60" r="52" fill="#F4ECFF" />
    <circle cx="60" cy="60" r="40" fill="#FFFFFF" stroke="#E0D3FF" strokeWidth="2.5" />
    <circle cx="60" cy="60" r="31" fill="none" stroke="#BDE8D2" strokeWidth="2" strokeDasharray="5 5" />
    <path d="M 60 26 L 71 60 L 60 54 L 49 60 Z" fill="#F26B8A" />
    <path d="M 60 94 L 71 60 L 60 66 L 49 60 Z" fill="#7FB5F2" />
    <circle cx="60" cy="60" r="5.5" fill="#FFFFFF" stroke="#8B68E0" strokeWidth="2.5" />
    <circle cx="24" cy="28" r="5" fill="#FFD9E8" />
    <circle cx="96" cy="30" r="4" fill="#CBEEDB" />
    <circle cx="98" cy="92" r="5" fill="#FFE6C2" />
  </svg>
);

export const GuardianCareIllustration: React.FC<{ className?: string }> = ({
  className = 'w-28 h-24',
}) => (
  <svg viewBox="0 0 140 112" fill="none" className={className} aria-hidden="true">
    <ellipse cx="70" cy="64" rx="58" ry="42" fill="#E7F8EF" />
    <circle cx="38" cy="38" r="18" fill="#E5F1FF" opacity="0.85" />
    <circle cx="104" cy="36" r="14" fill="#FDE8F2" opacity="0.9" />
    <path
      d="M 70 18 L 100 30 V 58 C 100 78, 86 92, 70 98 C 54 92, 40 78, 40 58 V 30 Z"
      fill="#FFFFFF"
      stroke="#BCEAD2"
      strokeWidth="3"
    />
    <path
      d="M 70 28 L 91 37 V 57 C 91 71, 81 82, 70 87 C 59 82, 49 71, 49 57 V 37 Z"
      fill="#E3F7EC"
    />
    <path
      d="M 70 72 C 69 72 56 64 56 54.5 C 56 49.5 60 46 64 46 C 67 46 69 47.8 70 49.5 C 71 47.8 73 46 76 46 C 80 46 84 49.5 84 54.5 C 84 64 71 72 70 72 Z"
      fill="#EC5B7E"
    />
    <circle cx="24" cy="80" r="5" fill="#D5C2FF" />
    <circle cx="118" cy="76" r="6" fill="#FFE0B5" />
  </svg>
);

export const CommunityCircleIllustration: React.FC<{ className?: string }> = ({
  className = 'w-28 h-24',
}) => (
  <svg viewBox="0 0 140 112" fill="none" className={className} aria-hidden="true">
    <ellipse cx="70" cy="58" rx="54" ry="42" fill="#FFF3EE" />
    <circle cx="70" cy="56" r="34" fill="none" stroke="#E2D3FF" strokeWidth="2.5" strokeDasharray="5 4" />
    <circle cx="70" cy="56" r="20" fill="#FFFFFF" stroke="#F7C7DD" strokeWidth="2.5" />
    <circle cx="70" cy="56" r="7" fill="#F05173" />
    <circle cx="42" cy="40" r="10" fill="#D8F6E5" stroke="#FFFFFF" strokeWidth="2.5" />
    <circle cx="98" cy="40" r="10" fill="#DCEEFF" stroke="#FFFFFF" strokeWidth="2.5" />
    <circle cx="52" cy="84" r="10" fill="#EAE0FF" stroke="#FFFFFF" strokeWidth="2.5" />
    <circle cx="94" cy="80" r="10" fill="#FFE0D7" stroke="#FFFFFF" strokeWidth="2.5" />
  </svg>
);

export const AdminOverviewIllustration: React.FC<{ className?: string }> = ({
  className = 'w-32 h-24',
}) => (
  <svg viewBox="0 0 160 110" fill="none" className={className} aria-hidden="true">
    <rect x="8" y="10" width="144" height="90" rx="22" fill="#FFFFFF" fillOpacity="0.88" stroke="#E7DAFF" strokeWidth="2" />
    <rect x="24" y="54" width="16" height="30" rx="8" fill="#CBEEDB" />
    <rect x="50" y="38" width="16" height="46" rx="8" fill="#BDD9FF" />
    <rect x="76" y="46" width="16" height="38" rx="8" fill="#F9C6DC" />
    <rect x="102" y="28" width="16" height="56" rx="8" fill="#C9B2FF" />
    <rect x="128" y="44" width="12" height="40" rx="6" fill="#FFD6BA" />
    <path d="M 28 46 L 58 32 L 84 40 L 110 22 L 134 34" stroke="#7E5ED8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="110" cy="22" r="4.5" fill="#F05173" stroke="#FFFFFF" strokeWidth="2" />
  </svg>
);
