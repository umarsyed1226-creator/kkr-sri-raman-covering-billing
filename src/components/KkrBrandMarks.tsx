import React from 'react';

export const GoldDiamondIcon: React.FC<{ className?: string }> = ({
  className = 'h-5 w-5',
}) => (
  <svg viewBox="0 0 64 56" aria-hidden="true" className={className}>
    <defs>
      <linearGradient id="kkrMiniDiamond" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fff9d1" />
        <stop offset="40%" stopColor="#f4c752" />
        <stop offset="100%" stopColor="#a46809" />
      </linearGradient>
    </defs>
    <polygon
      points="14,5 50,5 60,20 32,51 4,20"
      fill="url(#kkrMiniDiamond)"
      stroke="#6d3b04"
      strokeWidth="2.8"
      strokeLinejoin="round"
    />
    <polyline points="4,20 60,20" fill="none" stroke="#6d3b04" strokeWidth="2" />
    <polyline points="14,5 23,20 32,51 41,20 50,5" fill="none" stroke="#6d3b04" strokeWidth="1.8" />
    <polygon points="23,20 32,5 41,20" fill="#ffffff" fillOpacity="0.48" />
  </svg>
);

interface KkrWordmarkSvgProps {
  idPrefix: string;
  className?: string;
  monochrome?: boolean;
}

export const KkrWordmarkSvg: React.FC<KkrWordmarkSvgProps> = ({
  idPrefix,
  className = 'h-auto w-full',
  monochrome = false,
}) => {
  const goldFillId = `${idPrefix}_goldFill`;
  const crownGradId = `${idPrefix}_crownGrad`;
  const dotSphereId = `${idPrefix}_dotSphere`;
  const bevelId = `${idPrefix}_bevelShadow`;

  const strokeColor = monochrome ? '#000000' : '#6b3b03';
  const fillMain = monochrome ? '#000000' : `url(#${goldFillId})`;
  const fillCrown = monochrome ? '#000000' : `url(#${crownGradId})`;
  const fillDot = monochrome ? '#000000' : `url(#${dotSphereId})`;

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 600 185"
      className={className}
    >
      {!monochrome && (
        <defs>
          <linearGradient id={goldFillId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fff7be" />
            <stop offset="22%" stopColor="#f8d264" />
            <stop offset="48%" stopColor="#cf8e16" />
            <stop offset="68%" stopColor="#f7d872" />
            <stop offset="88%" stopColor="#b0700a" />
            <stop offset="100%" stopColor="#7d4804" />
          </linearGradient>
          <linearGradient id={crownGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fff6b8" />
            <stop offset="32%" stopColor="#f3ca55" />
            <stop offset="68%" stopColor="#bf8111" />
            <stop offset="100%" stopColor="#7e4a04" />
          </linearGradient>
          <radialGradient id={dotSphereId} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#fff9cc" />
            <stop offset="38%" stopColor="#f5c953" />
            <stop offset="78%" stopColor="#b5740c" />
            <stop offset="100%" stopColor="#6c3c03" />
          </radialGradient>
          <filter id={bevelId} x="-8%" y="-12%" width="116%" height="128%">
            <feDropShadow dx="1.5" dy="3" stdDeviation="1.8" floodColor="#552204" floodOpacity="0.4" />
          </filter>
        </defs>
      )}

      {/* Tilted Royal Crown perched on top-left corner of the first K */}
      <g
        transform="translate(88, 62) rotate(-28)"
        filter={monochrome ? undefined : `url(#${bevelId})`}
      >
        <path
          d="M-54,18 L-60,-22 L-30,0 L0,-36 L30,0 L60,-22 L54,18 Z"
          fill={fillCrown}
          stroke={strokeColor}
          strokeWidth={monochrome ? '3.5' : '2.8'}
          strokeLinejoin="round"
        />
        <circle cx="-60" cy="-24" r="6" fill={fillDot} stroke={strokeColor} strokeWidth="2" />
        <circle cx="0" cy="-39" r="7" fill={fillDot} stroke={strokeColor} strokeWidth="2" />
        <circle cx="60" cy="-24" r="6" fill={fillDot} stroke={strokeColor} strokeWidth="2" />
        <path
          d="M-54,20 Q0,13 54,20 L51,31 Q0,24 -51,31 Z"
          fill={fillCrown}
          stroke={strokeColor}
          strokeWidth={monochrome ? '3' : '2.2'}
        />
        {!monochrome && (
          <path d="M0,-28 C-6,-14 -7,0 0,14 C7,0 6,-14 0,-28 Z" fill="#fff4b5" opacity="0.55" />
        )}
      </g>

      {/* Bold Slab/Serif K . K . R */}
      <g filter={monochrome ? undefined : `url(#${bevelId})`}>
        <text
          x="114"
          y="164"
          fontFamily="'Playfair Display', Georgia, 'Times New Roman', serif"
          fontWeight="900"
          fontSize="138"
          fill={fillMain}
          stroke={strokeColor}
          strokeWidth={monochrome ? '5.5' : '3.2'}
          paintOrder="stroke fill"
        >
          K
        </text>
        <circle
          cx="248"
          cy="154"
          r="13.5"
          fill={fillDot}
          stroke={strokeColor}
          strokeWidth={monochrome ? '3' : '2.2'}
        />

        <text
          x="280"
          y="164"
          fontFamily="'Playfair Display', Georgia, 'Times New Roman', serif"
          fontWeight="900"
          fontSize="138"
          fill={fillMain}
          stroke={strokeColor}
          strokeWidth={monochrome ? '5.5' : '3.2'}
          paintOrder="stroke fill"
        >
          K
        </text>
        <circle
          cx="414"
          cy="154"
          r="13.5"
          fill={fillDot}
          stroke={strokeColor}
          strokeWidth={monochrome ? '3' : '2.2'}
        />

        <text
          x="446"
          y="164"
          fontFamily="'Playfair Display', Georgia, 'Times New Roman', serif"
          fontWeight="900"
          fontSize="138"
          fill={fillMain}
          stroke={strokeColor}
          strokeWidth={monochrome ? '5.5' : '3.2'}
          paintOrder="stroke fill"
        >
          R
        </text>
      </g>
    </svg>
  );
};

export const KkrHeaderLogo: React.FC<{ className?: string }> = ({
  className = 'w-[220px] sm:w-[260px]',
}) => (
  <div className={`flex flex-col items-center select-none ${className}`}>
    <KkrWordmarkSvg
      idPrefix="hdrKkr"
      className="h-auto w-[84%] drop-shadow-[0_2px_3px_rgba(74,22,4,0.22)]"
    />
    <p
      style={{ fontFamily: '"Noto Sans Tamil", sans-serif' }}
      className="-mt-1 text-center text-[18px] font-black leading-tight tracking-tight text-[#5e070f] sm:text-[22px] whitespace-nowrap"
    >
      ஸ்ரீ ராமன் கவரிங்
    </p>
  </div>
);

/**
 * Generates a self-contained SVG string of the exact K.K.R. tilted-crown logo
 * matching the official shop reference for crisp PDF receipt rendering.
 */
export function getKkrLogoSvgMarkup(monochrome = false): string {
  if (monochrome) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 185" width="600" height="185">
  <g transform="translate(88, 62) rotate(-28)">
    <path d="M-54,18 L-60,-22 L-30,0 L0,-36 L30,0 L60,-22 L54,18 Z" fill="#000000" stroke="#000000" stroke-width="3.5" stroke-linejoin="round"/>
    <circle cx="-60" cy="-24" r="6.5" fill="#000000"/>
    <circle cx="0" cy="-39" r="7.5" fill="#000000"/>
    <circle cx="60" cy="-24" r="6.5" fill="#000000"/>
    <path d="M-54,20 Q0,13 54,20 L51,31 Q0,24 -51,31 Z" fill="#000000"/>
  </g>
  <g>
    <text x="114" y="164" font-family="Georgia, 'Times New Roman', serif" font-weight="900" font-size="138" fill="#000000" stroke="#000000" stroke-width="5.5" paint-order="stroke fill">K</text>
    <circle cx="248" cy="154" r="14" fill="#000000"/>
    <text x="280" y="164" font-family="Georgia, 'Times New Roman', serif" font-weight="900" font-size="138" fill="#000000" stroke="#000000" stroke-width="5.5" paint-order="stroke fill">K</text>
    <circle cx="414" cy="154" r="14" fill="#000000"/>
    <text x="446" y="164" font-family="Georgia, 'Times New Roman', serif" font-weight="900" font-size="138" fill="#000000" stroke="#000000" stroke-width="5.5" paint-order="stroke fill">R</text>
  </g>
</svg>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 185" width="600" height="185">
  <defs>
    <linearGradient id="gFill" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#fff7be"/>
      <stop offset="22%" stop-color="#f8d264"/>
      <stop offset="48%" stop-color="#cf8e16"/>
      <stop offset="68%" stop-color="#f7d872"/>
      <stop offset="88%" stop-color="#b0700a"/>
      <stop offset="100%" stop-color="#7d4804"/>
    </linearGradient>
    <linearGradient id="gCrown" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#fff6b8"/>
      <stop offset="32%" stop-color="#f3ca55"/>
      <stop offset="68%" stop-color="#bf8111"/>
      <stop offset="100%" stop-color="#7e4a04"/>
    </linearGradient>
    <radialGradient id="gDot" cx="35%" cy="30%" r="70%">
      <stop offset="0%" stop-color="#fff9cc"/>
      <stop offset="38%" stop-color="#f5c953"/>
      <stop offset="78%" stop-color="#b5740c"/>
      <stop offset="100%" stop-color="#6c3c03"/>
    </radialGradient>
  </defs>
  <g transform="translate(88, 62) rotate(-28)">
    <path d="M-54,18 L-60,-22 L-30,0 L0,-36 L30,0 L60,-22 L54,18 Z" fill="url(#gCrown)" stroke="#6b3b03" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M0,-28 C-6,-14 -7,0 0,14 C7,0 6,-14 0,-28 Z" fill="#fff4b5" opacity="0.55"/>
    <circle cx="-60" cy="-24" r="6" fill="url(#gDot)" stroke="#6b3b03" stroke-width="2"/>
    <circle cx="0" cy="-39" r="7" fill="url(#gDot)" stroke="#6b3b03" stroke-width="2"/>
    <circle cx="60" cy="-24" r="6" fill="url(#gDot)" stroke="#6b3b03" stroke-width="2"/>
    <path d="M-54,20 Q0,13 54,20 L51,31 Q0,24 -51,31 Z" fill="url(#gCrown)" stroke="#6b3b03" stroke-width="2.2"/>
  </g>
  <g>
    <text x="114" y="164" font-family="Georgia, 'Times New Roman', serif" font-weight="900" font-size="138" fill="url(#gFill)" stroke="#6d3d04" stroke-width="3.2" paint-order="stroke fill">K</text>
    <circle cx="248" cy="154" r="13.5" fill="url(#gDot)" stroke="#683a03" stroke-width="2.2"/>
    <text x="280" y="164" font-family="Georgia, 'Times New Roman', serif" font-weight="900" font-size="138" fill="url(#gFill)" stroke="#6d3d04" stroke-width="3.2" paint-order="stroke fill">K</text>
    <circle cx="414" cy="154" r="13.5" fill="url(#gDot)" stroke="#683a03" stroke-width="2.2"/>
    <text x="446" y="164" font-family="Georgia, 'Times New Roman', serif" font-weight="900" font-size="138" fill="url(#gFill)" stroke="#6d3d04" stroke-width="3.2" paint-order="stroke fill">R</text>
  </g>
</svg>`;
}
