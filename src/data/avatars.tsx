import React from 'react';

export interface AvatarDefinition {
  id: string;
  label: string;
  accent: string;
  bg: string;
  renderSvg: (className?: string) => React.ReactNode;
}

export const AVATARS: AvatarDefinition[] = [
  {
    id: 'detective_hat',
    label: 'Inspetor',
    accent: '#F59E0B',
    bg: '#272013',
    renderSvg: (className = 'w-full h-full') => (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <path
          d="M12 36C12 36 20 39 32 39C44 39 52 36 52 36C54 36 56 38 54 40C49 44 40 46 32 46C24 46 15 44 10 40C8 38 10 36 12 36Z"
          fill="#F59E0B"
        />
        <path
          d="M19 36L22 18C22.5 15.5 25 14 27.5 15L32 17L36.5 15C39 14 41.5 15.5 42 18L45 36H19Z"
          fill="#D97706"
        />
        <path d="M20.5 31H43.5V35H20.5V31Z" fill="#1E1B18" />
        <circle cx="32" cy="49" r="3" fill="#FDE68A" opacity="0.45" />
      </svg>
    ),
  },
  {
    id: 'raven',
    label: 'Corvo',
    accent: '#94A3B8',
    bg: '#1A202C',
    renderSvg: (className = 'w-full h-full') => (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <path
          d="M18 48C18 35 23 23 32 18C37 15 43 16 46 20L54 22L46 27C47 34 43 43 36 48H18Z"
          fill="#94A3B8"
        />
        <path d="M22 48C23 38 28 30 37 28C35 37 31 44 26 48H22Z" fill="#475569" />
        <circle cx="40" cy="22" r="2.2" fill="#0B0D12" />
        <circle cx="40.6" cy="21.4" r="0.8" fill="#F8FAFC" />
      </svg>
    ),
  },
  {
    id: 'mask',
    label: 'Máscara',
    accent: '#E11D48',
    bg: '#2A1219',
    renderSvg: (className = 'w-full h-full') => (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <path
          d="M12 24C12 20 20 18 32 22C44 18 52 20 52 24C52 36 44 46 32 46C20 46 12 36 12 24Z"
          fill="#F43F5E"
        />
        <path
          d="M17 28C19 25 25 25 27 29C25 32 19 32 17 28Z"
          fill="#0B0D12"
        />
        <path
          d="M37 29C39 25 45 25 47 28C45 32 39 32 37 29Z"
          fill="#0B0D12"
        />
        <path d="M29 38C31 40 33 40 35 38" stroke="#FFE4E6" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'vial',
    label: 'Elixir',
    accent: '#10B981',
    bg: '#0E241E',
    renderSvg: (className = 'w-full h-full') => (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <rect x="26" y="12" width="12" height="5" rx="2" fill="#A7F3D0" />
        <path d="M28 17H36V25L47 41C49 44 47 49 43 49H21C17 49 15 44 17 41L28 25V17Z" fill="#065F46" stroke="#34D399" strokeWidth="2.5" />
        <path d="M20 39H44L45.5 42C46.5 44 45 47 42.5 47H21.5C19 47 17.5 44 18.5 42L20 39Z" fill="#10B981" />
        <circle cx="29" cy="42" r="1.8" fill="#D1FAE5" />
        <circle cx="36" cy="44" r="1.3" fill="#D1FAE5" />
      </svg>
    ),
  },
  {
    id: 'watch',
    label: 'Relógio',
    accent: '#D4AF37',
    bg: '#231E11',
    renderSvg: (className = 'w-full h-full') => (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <rect x="29" y="10" width="6" height="6" rx="1.5" fill="#FBBF24" />
        <circle cx="32" cy="12" r="4" stroke="#FBBF24" strokeWidth="2" />
        <circle cx="32" cy="35" r="16" fill="#1C1917" stroke="#FBBF24" strokeWidth="3" />
        <circle cx="32" cy="35" r="11" stroke="#FDE68A" strokeOpacity="0.3" strokeWidth="1.2" />
        <path d="M32 26V35L38 39" stroke="#FBBF24" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="32" cy="35" r="2" fill="#FEF3C7" />
      </svg>
    ),
  },
  {
    id: 'dagger',
    label: 'Adaga',
    accent: '#EF4444',
    bg: '#291214',
    renderSvg: (className = 'w-full h-full') => (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <path d="M32 10L38 34L32 38L26 34L32 10Z" fill="#E2E8F0" />
        <path d="M32 10L38 34L32 38V10Z" fill="#94A3B8" />
        <rect x="21" y="36" width="22" height="4" rx="2" fill="#EF4444" />
        <rect x="29.5" y="40" width="5" height="11" rx="2" fill="#7F1D1D" />
        <circle cx="32" cy="52" r="3" fill="#EF4444" />
      </svg>
    ),
  },
  {
    id: 'cat',
    label: 'Gato Preto',
    accent: '#A855F7',
    bg: '#1E152A',
    renderSvg: (className = 'w-full h-full') => (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <path
          d="M18 16L25 23C27 22 30 21.5 32 21.5C34 21.5 37 22 39 23L46 16L48 31C48 41 41 49 32 49C23 49 16 41 16 31L18 16Z"
          fill="#27272A"
          stroke="#C084FC"
          strokeWidth="2.2"
        />
        <ellipse cx="26" cy="33" rx="2.8" ry="3.5" fill="#FACC15" />
        <ellipse cx="38" cy="33" rx="2.8" ry="3.5" fill="#FACC15" />
        <rect x="25.5" y="30.5" width="1" height="5" rx="0.5" fill="#0B0D12" />
        <rect x="37.5" y="30.5" width="1" height="5" rx="0.5" fill="#0B0D12" />
        <path d="M30 39L32 41L34 39" stroke="#C084FC" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: 'moon',
    label: 'Lua',
    accent: '#38BDF8',
    bg: '#0F1F2E',
    renderSvg: (className = 'w-full h-full') => (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <path
          d="M38 14C27.5 14 19 22.5 19 33C19 43.5 27.5 52 38 52C42.2 52 46.1 50.6 49.2 48.3C41.8 47.4 36 41.1 36 33.4C36 25.5 42 19.1 49.6 18.4C46.4 15.7 42.4 14 38 14Z"
          fill="#7DD3FC"
        />
        <circle cx="44" cy="24" r="2" fill="#BAE6FD" />
        <circle cx="48" cy="34" r="1.5" fill="#BAE6FD" />
      </svg>
    ),
  },
  {
    id: 'tophat',
    label: 'Cartola',
    accent: '#CBD5E1',
    bg: '#1A1E26',
    renderSvg: (className = 'w-full h-full') => (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <rect x="19" y="14" width="26" height="26" rx="3" fill="#334155" />
        <rect x="19" y="33" width="26" height="5" fill="#DC2626" />
        <rect x="11" y="39" width="42" height="5" rx="2.5" fill="#E2E8F0" />
        <path d="M24 20H28V30H24V20Z" fill="#475569" opacity="0.6" />
      </svg>
    ),
  },
  {
    id: 'rose',
    label: 'Rosa',
    accent: '#FB7185',
    bg: '#2A131A',
    renderSvg: (className = 'w-full h-full') => (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <path d="M32 35V53" stroke="#10B981" strokeWidth="3" strokeLinecap="round" />
        <path d="M32 45C36 42 40 42 42 45C39 47 35 47 32 45Z" fill="#10B981" />
        <path
          d="M21 24C21 17 26 13 32 13C38 13 43 17 43 24C43 32 38 37 32 37C26 37 21 32 21 24Z"
          fill="#E11D48"
        />
        <path
          d="M26 22C26 19 29 17 32 17C35 17 38 19 38 22C38 26 35 29 32 29C29 29 26 26 26 22Z"
          fill="#FB7185"
        />
        <path d="M29 21C30 23 34 23 35 21" stroke="#881337" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'lantern',
    label: 'Lanterna',
    accent: '#FB923C',
    bg: '#261910',
    renderSvg: (className = 'w-full h-full') => (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <path d="M26 14C26 11.5 28.5 10 32 10C35.5 10 38 11.5 38 14" stroke="#FDBA74" strokeWidth="2.5" />
        <rect x="22" y="15" width="20" height="4" rx="2" fill="#9A3412" />
        <rect x="21" y="19" width="22" height="24" rx="4" fill="#F97316" fillOpacity="0.25" stroke="#FB923C" strokeWidth="2.5" />
        <path d="M32 24C35 28 36 32 32 36C28 32 29 28 32 24Z" fill="#FDE047" />
        <rect x="20" y="43" width="24" height="5" rx="2" fill="#9A3412" />
      </svg>
    ),
  },
  {
    id: 'magnifying',
    label: 'Lupa',
    accent: '#2DD4BF',
    bg: '#102424',
    renderSvg: (className = 'w-full h-full') => (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <circle cx="28" cy="27" r="13" fill="#0F766E" fillOpacity="0.35" stroke="#2DD4BF" strokeWidth="3.5" />
        <path d="M38 37L49 48" stroke="#5EEAD4" strokeWidth="5" strokeLinecap="round" />
        <path d="M22 23C24 20 27 19 30 19" stroke="#CCFBF1" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
];

export function getAvatar(avatarId: string): AvatarDefinition {
  return AVATARS.find((a) => a.id === avatarId) ?? AVATARS[0];
}

interface AvatarGraphicProps {
  avatarId: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  eliminated?: boolean;
  sleeping?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarGraphicProps['size']>, string> = {
  xs: 'w-8 h-8 rounded-lg',
  sm: 'w-11 h-11 rounded-xl',
  md: 'w-14 h-14 rounded-2xl',
  lg: 'w-20 h-20 rounded-2xl',
  xl: 'w-28 h-28 rounded-3xl',
};

export const AvatarGraphic: React.FC<AvatarGraphicProps> = ({
  avatarId,
  size = 'md',
  eliminated = false,
  sleeping = false,
  className = '',
}) => {
  const avatar = getAvatar(avatarId);

  return (
    <div
      className={`relative shrink-0 overflow-hidden border border-white/10 flex items-center justify-center select-none transition-all duration-300 ${
        SIZE_CLASSES[size]
      } ${eliminated ? 'grayscale opacity-45' : ''} ${sleeping ? 'opacity-75' : ''} ${className}`}
      style={{ backgroundColor: avatar.bg }}
    >
      <div className="w-[78%] h-[78%]">{avatar.renderSvg()}</div>

      {eliminated && (
        <div
          className="absolute inset-0 bg-black/55 flex items-center justify-center"
          aria-label="Eliminado"
        >
          <svg viewBox="0 0 24 24" className="w-1/2 h-1/2 text-red-500" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
          </svg>
        </div>
      )}

      {!eliminated && sleeping && (
        <div
          className="absolute bottom-1 right-1 bg-slate-950/85 border border-white/10 rounded-md px-1 py-0.5 text-[10px] font-mono text-slate-300 leading-none"
          aria-hidden="true"
        >
          zzZ
        </div>
      )}
    </div>
  );
};
