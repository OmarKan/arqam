// Icons and ornaments from the approved design. All are decorative (aria-hidden).
import type { CSSProperties, ReactNode } from 'react';

type P = { size?: number; style?: CSSProperties; className?: string };

const Svg = ({ size = 24, children, style, className, fill = 'none', sw = 1.6 }: P & { children: ReactNode; fill?: string; sw?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={fill === 'none' ? 'currentColor' : 'none'} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={style} className={className}>
    {children}
  </svg>
);

export const IHome = (p: P) => (
  <Svg {...p}><path d="M3 21h18" /><path d="M5.5 21v-9c0-3.6 2.9-6.4 6.5-8.6 3.6 2.2 6.5 5 6.5 8.6v9" /><path d="M9 21v-6.5a3 3 0 0 1 6 0V21" /><path d="M12 7.5v1.6" /></Svg>
);
export const IMemorizeTab = (p: P) => (
  <Svg {...p}><path d="M12 6.5C9.8 5 6.8 4.6 4 5v9.5c2.8-.4 5.8 0 8 1.5 2.2-1.5 5.2-1.9 8-1.5V5c-2.8-.4-5.8 0-8 1.5z" /><path d="M12 6.5V16" /><path d="M7 21l10-5M17 21L7 16" /></Svg>
);
export const IReviseTab = (p: P) => (
  <Svg {...p}><path d="M20 12a8 8 0 1 1-2.35-5.65" /><path d="M20 4v4.2h-4.2" /><path d="M12 8.6l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1z" /></Svg>
);
export const IBook = (p: P) => (
  <Svg sw={1.7} {...p}><path d="M12 6.5C9.8 5 6.8 4.6 4 5v11c2.8-.4 5.8 0 8 1.5 2.2-1.5 5.2-1.9 8-1.5V5c-2.8-.4-5.8 0-8 1.5z" /><path d="M12 6.5v11" /></Svg>
);
export const IRevise = (p: P) => (
  <Svg sw={1.8} {...p}><path d="M20 12a8 8 0 1 1-2.35-5.65" /><path d="M20 4v4.2h-4.2" /></Svg>
);
export const ISettings = (p: P) => (
  <Svg {...p}><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></Svg>
);
export const IShield = (p: P) => (
  <Svg {...p}><path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z" /><path d="M9 12l2 2 4-4" /></Svg>
);
export const IClose = (p: P) => <Svg sw={1.8} size={20} {...p}><path d="M6 6l12 12M18 6L6 18" /></Svg>;
export const ICheck = (p: P) => <Svg sw={2.2} {...p}><path d="M5 12.5l4.5 4.5L19 7.5" /></Svg>;
export const IChevronLeft = (p: P) => <Svg sw={1.8} {...p}><path d="M15 6l-6 6 6 6" /></Svg>;
export const IChevronRight = (p: P) => <Svg sw={1.8} {...p}><path d="M9 6l6 6-6 6" /></Svg>;
export const IPlay = (p: P) => (
  <Svg fill="currentColor" {...p}><path d="M6.5 12.9l8.9 5.5A1 1 0 0 0 17 17.5v-11a1 1 0 0 0-1.6-.9L6.5 11.1a1 1 0 0 0 0 1.8z" /></Svg>
);
export const IPause = (p: P) => (
  <Svg fill="currentColor" {...p}><rect x="6.5" y="5" width="4" height="14" rx="1.4" /><rect x="13.5" y="5" width="4" height="14" rx="1.4" /></Svg>
);
export const IInfo = (p: P) => <Svg sw={1.7} size={18} {...p} style={{ color: 'var(--green)', ...p.style }}><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8v.01" /></Svg>;
export const ICalendar = (p: P) => <Svg {...p}><rect x="4" y="5" width="16" height="15" rx="3" /><path d="M8 3v4M16 3v4M4 10h16" /></Svg>;
export const IPages = (p: P) => <Svg {...p}><path d="M7 3h8l4 4v14H7z" /><path d="M15 3v4h4M4 6v15h11" /></Svg>;
export const IUpload = (p: P) => <Svg sw={1.7} {...p}><path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M5 14v5h14v-5" /></Svg>;
export const IDownload = (p: P) => <Svg sw={1.7} {...p}><path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 14v5h14v-5" /></Svg>;
export const ITable = (p: P) => <Svg sw={1.7} {...p}><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M4 10h16M4 15h16M10 10v10" /></Svg>;
export const ITrash = (p: P) => <Svg sw={1.8} {...p}><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></Svg>;
export const IAward = (p: P) => <Svg sw={1.7} {...p}><circle cx="12" cy="9" r="5.5" /><path d="M8.5 13.5L7 21l5-2.6L17 21l-1.5-7.5" /></Svg>;
export const ISearch = (p: P) => <Svg sw={1.8} size={18} {...p}><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4-4" /></Svg>;

/** The four mistake-type icons, in MISTAKE_TYPES order. */
export const MistakeIcon = ({ type }: { type: number }) => {
  if (type === 0) return <Svg size={22}><circle cx="16" cy="12" r="4.5" /><path d="M3 12h6.5M6 9l-3 3 3 3" /></Svg>;
  if (type === 1)
    return (
      <Svg size={22}>
        <path d="M3 12h4M17 12h4" />
        <circle cx="10" cy="12" r=".7" fill="currentColor" /><circle cx="12" cy="12" r=".7" fill="currentColor" /><circle cx="14" cy="12" r=".7" fill="currentColor" />
      </Svg>
    );
  if (type === 2) return <Svg size={22}><path d="M4 8h16M4 16h5M15 16h5" /><path d="M10.5 13.5l3 5M13.5 13.5l-3 5" /></Svg>;
  return <Svg size={22}><path d="M4 8h13l-3-3M20 16H7l3 3" /></Svg>;
};

/** Eight-pointed star (Khatam), used in the logo and backgrounds. */
export const Star = ({ size = 26, sw = 1.4 }: { size?: number; sw?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinejoin="round" aria-hidden="true">
    <rect x="5.5" y="5.5" width="13" height="13" />
    <rect x="5.5" y="5.5" width="13" height="13" transform="rotate(45 12 12)" />
    <circle cx="12" cy="12" r="2.6" />
  </svg>
);

/** Ayah-marker frame around page numbers. */
export const AyahFrame = ({ size, label, fontSize, className, detailed = true }: { size: number; label: string; fontSize: number; className?: string; detailed?: boolean }) => (
  <div style={{ position: 'relative', width: size, height: size, flex: 'none' }}>
    <svg className={className} width={size} height={size} viewBox="0 0 120 120" fill="none" stroke="var(--gold)" aria-hidden="true">
      <g strokeWidth={detailed ? 1.4 : 2.4}>
        <rect x="25" y="25" width="70" height="70" rx="4" />
        <rect x="25" y="25" width="70" height="70" rx="4" transform="rotate(45 60 60)" />
      </g>
      {detailed ? (
        <>
          <circle cx="60" cy="60" r="31" strokeWidth="1" strokeOpacity=".55" />
          <circle cx="60" cy="60" r="27" strokeWidth="2.2" />
          <g fill="var(--gold)" stroke="none">
            <circle cx="60" cy="9" r="2.2" /><circle cx="60" cy="111" r="2.2" /><circle cx="9" cy="60" r="2.2" /><circle cx="111" cy="60" r="2.2" />
          </g>
        </>
      ) : (
        <circle cx="60" cy="60" r="27" strokeWidth="3" />
      )}
    </svg>
    <b style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize, color: 'var(--text)' }}>{label}</b>
  </div>
);

/** Background geometric pattern, fading out downward. */
export const Pattern = ({ id, height = 520, opacity = 0.08, fade = true }: { id: string; height?: number; opacity?: number; fade?: boolean }) => (
  <svg className="pattern" height={height} aria-hidden="true" style={{ width: '100%' }}>
    <defs>
      <pattern id={`${id}p`} width="96" height="96" patternUnits="userSpaceOnUse">
        <g fill="none" stroke="#3ddc97" strokeOpacity={opacity} strokeWidth="1">
          <rect x="30.5" y="30.5" width="35" height="35" />
          <rect x="30.5" y="30.5" width="35" height="35" transform="rotate(45 48 48)" />
          <circle cx="48" cy="48" r="9.5" />
          <path d="M30.5 30.5L0 0M65.5 30.5L96 0M30.5 65.5L0 96M65.5 65.5L96 96M48 23V0M48 73v23M23 48H0M73 48h23" />
        </g>
      </pattern>
      <linearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff" />
        <stop offset="1" stopColor="#fff" stopOpacity={fade ? 0 : 1} />
      </linearGradient>
      <mask id={`${id}m`}>
        <rect width="100%" height={height} fill={`url(#${id}f)`} />
      </mask>
    </defs>
    <rect width="100%" height={height} fill={`url(#${id}p)`} mask={`url(#${id}m)`} />
  </svg>
);

/** Progress ring. */
export const Ring = ({ size, r, sw, value, gradId, track = 'rgba(255,255,255,.07)', color, children, ornament }: {
  size: number; r: number; sw: number; value: number; gradId?: string; track?: string; color?: string; children?: ReactNode; ornament?: boolean;
}) => {
  const c = 2 * Math.PI * r;
  const off = c * (1 - Math.max(0, Math.min(1, value)));
  const mid = size / 2;
  return (
    <div style={{ position: 'relative', width: size, height: size, flex: 'none' }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        {gradId && (
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#7ef0c0" />
              <stop offset="1" stopColor="#1f9e68" />
            </linearGradient>
          </defs>
        )}
        {ornament && (
          <g fill="none" stroke="rgba(217,182,111,.22)" strokeWidth="1">
            <rect x={mid - size * 0.22} y={mid - size * 0.22} width={size * 0.44} height={size * 0.44} />
            <rect x={mid - size * 0.22} y={mid - size * 0.22} width={size * 0.44} height={size * 0.44} transform={`rotate(45 ${mid} ${mid})`} />
          </g>
        )}
        <g transform={`rotate(-90 ${mid} ${mid})`}>
          <circle cx={mid} cy={mid} r={r} fill="none" stroke={track} strokeWidth={sw} />
          {value > 0 && (
            <circle className="arc" cx={mid} cy={mid} r={r} fill="none" stroke={color ?? `url(#${gradId})`} strokeWidth={sw} strokeLinecap="round"
              strokeDasharray={c} strokeDashoffset={off} style={{ ['--dash' as string]: c }} />
          )}
        </g>
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>{children}</div>
    </div>
  );
};
