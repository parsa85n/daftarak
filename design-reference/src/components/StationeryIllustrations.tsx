import React from 'react';
import { motion } from 'framer-motion';
import type { Product } from '../types/domain';

/* Shared palette constants matching index.css 60-30-10 tokens */
const PAPER = '#FAF7F0';
const PAPER_BRIGHT = '#FFFDF8';
const PAPER_TINT = '#F2ECE0';
const PAPER_SHADOW = '#DDD2BF';
const NAVY = '#1F3A5F';
const NAVY_DEEP = '#162A46';
const NAVY_MID = '#35547E';
const NAVY_SOFT = '#E9EFF6';
const ACCENT = '#C2410C';
const ACCENT_DARK = '#9A3412';
const ACCENT_SOFT = '#FBECE6';
const LINE = '#CBBFA9';

/* ============================================================================
 * Hand-drawn animated underline (for hero headline highlight)
 * ============================================================================ */
export const HandDrawnUnderline: React.FC<{ className?: string; delay?: number }> = ({
  className = '',
  delay = 0.45,
}) => (
  <svg
    viewBox="0 0 220 18"
    fill="none"
    preserveAspectRatio="none"
    aria-hidden="true"
    className={`pointer-events-none block h-3 w-full ${className}`}
  >
    <motion.path
      d="M4 12.5C42 4.5 96 3.5 148 9.2C176 12.3 199 10.6 216 7.4"
      stroke={ACCENT}
      strokeWidth="4.2"
      strokeLinecap="round"
      initial={{ pathLength: 0, opacity: 0 }}
      animate={{ pathLength: 1, opacity: 1 }}
      transition={{ duration: 0.75, delay, ease: [0.22, 1, 0.36, 1] }}
    />
    <motion.path
      d="M18 15.2C68 10.8 134 11.4 198 14"
      stroke={NAVY}
      strokeOpacity="0.22"
      strokeWidth="1.8"
      strokeLinecap="round"
      initial={{ pathLength: 0, opacity: 0 }}
      animate={{ pathLength: 1, opacity: 1 }}
      transition={{ duration: 0.6, delay: delay + 0.2, ease: [0.22, 1, 0.36, 1] }}
    />
  </svg>
);

/* ============================================================================
 * Category Illustration (multi-layer, animated separately on parent hover!)
 * ============================================================================ */
export const CategoryIllustration: React.FC<{
  slug: string;
  hovered?: boolean;
  className?: string;
}> = ({ slug, hovered = false, className = '' }) => {
  const ease = [0.22, 1, 0.36, 1] as const;

  if (slug === 'notebooks-paper') {
    return (
      <svg viewBox="0 0 200 140" className={className} fill="none" aria-hidden="true">
        {/* Back grid sheet */}
        <motion.g
          animate={{ x: hovered ? -8 : 0, rotate: hovered ? -6 : -3 }}
          transition={{ duration: 0.32, ease }}
          style={{ transformOrigin: '100px 75px' }}
        >
          <rect x="46" y="20" width="96" height="102" rx="6" fill={PAPER_BRIGHT} stroke={LINE} strokeWidth="1.5" />
          {[36, 48, 60, 72, 84, 96, 108].map((y) => (
            <line key={y} x1="56" y1={y} x2="132" y2={y} stroke={NAVY_SOFT} strokeWidth="1.3" />
          ))}
        </motion.g>
        {/* Soft shadow */}
        <ellipse cx="106" cy="126" rx="50" ry="7" fill={PAPER_SHADOW} opacity="0.65" />
        {/* Openable notebook cover */}
        <rect x="64" y="24" width="76" height="96" rx="5" fill={PAPER_BRIGHT} stroke={NAVY} strokeWidth="1.5" />
        <motion.g
          animate={{ x: hovered ? 5 : 0, scaleX: hovered ? 0.86 : 1, skewY: hovered ? -5 : 0 }}
          transition={{ duration: 0.36, ease }}
          style={{ transformOrigin: '58px 72px' }}
        >
          <rect x="58" y="22" width="78" height="98" rx="6" fill={NAVY} />
          <rect x="58" y="22" width="14" height="98" rx="3" fill={NAVY_DEEP} />
          {/* Elastic band */}
          <rect x="118" y="22" width="6" height="98" fill={ACCENT} />
          {/* Label plate */}
          <rect x="80" y="44" width="32" height="22" rx="3" fill={PAPER} />
          <line x1="86" y1="52" x2="106" y2="52" stroke={NAVY} strokeWidth="1.5" strokeLinecap="round" />
          <line x1="86" y1="59" x2="100" y2="59" stroke={ACCENT} strokeWidth="1.5" strokeLinecap="round" />
        </motion.g>
        {/* Bookmark ribbon */}
        <motion.path
          d="M96 118V134L101 129L106 134V118H96Z"
          fill={ACCENT}
          animate={{ y: hovered ? 4 : 0 }}
          transition={{ duration: 0.3, ease }}
        />
        {/* Washi tape top corner */}
        <motion.rect
          x="118"
          y="14"
          width="36"
          height="12"
          rx="1.5"
          fill={ACCENT_SOFT}
          stroke={ACCENT}
          strokeOpacity="0.35"
          strokeDasharray="3 2"
          animate={{ rotate: hovered ? 18 : 12, y: hovered ? -3 : 0 }}
          transition={{ duration: 0.3, ease }}
          style={{ transformOrigin: '136px 20px' }}
        />
      </svg>
    );
  }

  if (slug === 'writing-tools') {
    return (
      <svg viewBox="0 0 200 140" className={className} fill="none" aria-hidden="true">
        <ellipse cx="100" cy="122" rx="58" ry="8" fill={PAPER_SHADOW} opacity="0.6" />
        {/* Ink bottle */}
        <motion.g
          animate={{ y: hovered ? -3 : 0 }}
          transition={{ duration: 0.32, ease }}
        >
          <rect x="34" y="64" width="52" height="50" rx="8" fill={PAPER_BRIGHT} stroke={NAVY} strokeWidth="1.5" />
          <rect x="40" y="74" width="40" height="34" rx="4" fill={NAVY} />
          <rect x="46" y="48" width="28" height="16" rx="3" fill={NAVY_DEEP} />
          <line x1="46" y1="54" x2="74" y2="54" stroke={PAPER} strokeOpacity="0.3" strokeWidth="1.5" />
          <rect x="45" y="82" width="30" height="17" rx="2" fill={PAPER} />
          <line x1="50" y1="88" x2="70" y2="88" stroke={ACCENT} strokeWidth="1.6" strokeLinecap="round" />
          <line x1="50" y1="93" x2="64" y2="93" stroke={NAVY} strokeOpacity="0.5" strokeWidth="1.2" strokeLinecap="round" />
        </motion.g>
        {/* Fountain pen rotating smoothly on hover */}
        <motion.g
          animate={{ rotate: hovered ? -12 : -28, x: hovered ? 6 : 0, y: hovered ? -5 : 0 }}
          transition={{ duration: 0.38, ease }}
          style={{ transformOrigin: '132px 72px' }}
        >
          {/* Pen body */}
          <rect x="122" y="18" width="18" height="72" rx="5" fill={NAVY} />
          <rect x="122" y="54" width="18" height="6" fill={ACCENT} />
          {/* Clip */}
          <rect x="140" y="24" width="4" height="28" rx="2" fill={ACCENT} />
          {/* Grip */}
          <path d="M124 90H138L136 102H126L124 90Z" fill={NAVY_DEEP} />
          {/* Gold/accent nib */}
          <path d="M126 102H136L131 120L126 102Z" fill={PAPER_BRIGHT} stroke={ACCENT} strokeWidth="1.6" />
          <line x1="131" y1="103" x2="131" y2="117" stroke={ACCENT} strokeWidth="1.2" />
          <circle cx="131" cy="109" r="1.4" fill={NAVY} />
        </motion.g>
        {/* Ink dot flourish */}
        <motion.circle
          cx="154"
          cy="108"
          r="5"
          fill={ACCENT}
          animate={{ scale: hovered ? 1.28 : 1 }}
          transition={{ duration: 0.28, ease }}
          style={{ transformOrigin: '154px 108px' }}
        />
        <motion.circle
          cx="166"
          cy="98"
          r="2.6"
          fill={NAVY}
          animate={{ scale: hovered ? 1.35 : 1, x: hovered ? 3 : 0 }}
          transition={{ duration: 0.32, ease }}
          style={{ transformOrigin: '166px 98px' }}
        />
      </svg>
    );
  }

  if (slug === 'planners') {
    return (
      <svg viewBox="0 0 200 140" className={className} fill="none" aria-hidden="true">
        <ellipse cx="100" cy="124" rx="64" ry="8" fill={PAPER_SHADOW} opacity="0.65" />
        {/* Open spread planner */}
        <motion.g
          animate={{ y: hovered ? -3 : 0, scale: hovered ? 1.03 : 1 }}
          transition={{ duration: 0.32, ease }}
          style={{ transformOrigin: '100px 72px' }}
        >
          {/* Back cover */}
          <rect x="28" y="28" width="144" height="90" rx="6" fill={NAVY} />
          {/* Left page */}
          <rect x="34" y="32" width="64" height="80" rx="3" fill={PAPER_BRIGHT} />
          {/* Right page */}
          <rect x="102" y="32" width="64" height="80" rx="3" fill={PAPER} />
          {/* Spine rings */}
          {[42, 56, 70, 84, 98].map((y) => (
            <rect key={y} x="95" y={y} width="10" height="4" rx="2" fill={ACCENT} />
          ))}
          {/* Weekly boxes */}
          {[42, 58, 74, 90].map((y) => (
            <rect key={y} x="42" y={y} width="48" height="11" rx="2" fill={NAVY_SOFT} />
          ))}
          <rect x="42" y="42" width="16" height="11" rx="2" fill={ACCENT_SOFT} />
          <rect x="42" y="74" width="12" height="11" rx="2" fill={ACCENT} opacity="0.85" />
          {/* Dot grid right page */}
          {[46, 58, 70, 82, 94].map((y) =>
            [114, 126, 138, 150].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.4" fill={NAVY} opacity="0.3" />),
          )}
        </motion.g>
        {/* Checkmark sticker floating */}
        <motion.g
          animate={{ y: hovered ? -6 : 0, rotate: hovered ? 8 : -5 }}
          transition={{ duration: 0.34, ease }}
          style={{ transformOrigin: '150px 28px' }}
        >
          <rect x="132" y="16" width="38" height="24" rx="4" fill={ACCENT} />
          <path d="M142 28L148 34L160 22" stroke={PAPER_BRIGHT} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </motion.g>
      </svg>
    );
  }

  if (slug === 'markers-highlighters') {
    return (
      <svg viewBox="0 0 200 140" className={className} fill="none" aria-hidden="true">
        <ellipse cx="100" cy="124" rx="60" ry="7" fill={PAPER_SHADOW} opacity="0.65" />
        {/* Three fanning markers */}
        <motion.g
          animate={{ rotate: hovered ? -18 : -10, x: hovered ? -6 : 0 }}
          transition={{ duration: 0.34, ease }}
          style={{ transformOrigin: '92px 112px' }}
        >
          <rect x="66" y="34" width="20" height="78" rx="4" fill={NAVY} />
          <rect x="66" y="20" width="20" height="16" rx="3" fill={NAVY_DEEP} />
          <rect x="70" y="54" width="12" height="36" rx="2" fill={PAPER_BRIGHT} opacity="0.9" />
        </motion.g>
        <motion.g
          animate={{ y: hovered ? -8 : 0 }}
          transition={{ duration: 0.3, ease }}
        >
          <rect x="92" y="28" width="22" height="84" rx="4" fill={ACCENT} />
          <rect x="92" y="14" width="22" height="16" rx="3" fill={ACCENT_DARK} />
          <rect x="96" y="48" width="14" height="38" rx="2" fill={PAPER_BRIGHT} opacity="0.92" />
        </motion.g>
        <motion.g
          animate={{ rotate: hovered ? 18 : 10, x: hovered ? 6 : 0 }}
          transition={{ duration: 0.34, ease }}
          style={{ transformOrigin: '112px 112px' }}
        >
          <rect x="118" y="36" width="20" height="76" rx="4" fill={NAVY_MID} />
          <rect x="118" y="22" width="20" height="16" rx="3" fill={NAVY} />
          <rect x="122" y="56" width="12" height="34" rx="2" fill={ACCENT_SOFT} />
        </motion.g>
        {/* Highlight swatch stroke */}
        <motion.rect
          x="36"
          y="108"
          width="128"
          height="10"
          rx="5"
          fill={ACCENT_SOFT}
          animate={{ scaleX: hovered ? 1.08 : 1 }}
          transition={{ duration: 0.32, ease }}
          style={{ transformOrigin: '100px 113px' }}
        />
      </svg>
    );
  }

  /* desk-accessories or default */
  return (
    <svg viewBox="0 0 200 140" className={className} fill="none" aria-hidden="true">
      <ellipse cx="100" cy="124" rx="64" ry="7" fill={PAPER_SHADOW} opacity="0.65" />
      {/* Desk tray base */}
      <rect x="30" y="76" width="140" height="40" rx="8" fill={NAVY} />
      <rect x="36" y="82" width="84" height="28" rx="4" fill={PAPER_TINT} />
      <rect x="126" y="82" width="38" height="28" rx="4" fill={NAVY_DEEP} />
      {/* Ruler sliding right on hover */}
      <motion.g
        animate={{ x: hovered ? 8 : 0, rotate: hovered ? -3 : 0 }}
        transition={{ duration: 0.34, ease }}
        style={{ transformOrigin: '78px 66px' }}
      >
        <rect x="44" y="54" width="68" height="18" rx="3" fill={ACCENT} />
        {[52, 60, 68, 76, 84, 92, 100].map((x, i) => (
          <line key={x} x1={x} y1="54" x2={x} y2={i % 2 === 0 ? 64 : 60} stroke={PAPER_BRIGHT} strokeWidth="1.4" />
        ))}
      </motion.g>
      {/* Paper clip rising */}
      <motion.path
        d="M142 84V44C142 38 152 38 152 44V78C152 82 146 82 146 78V48"
        stroke={PAPER_BRIGHT}
        strokeWidth="3"
        strokeLinecap="round"
        animate={{ y: hovered ? -10 : 0, rotate: hovered ? 6 : 0 }}
        transition={{ duration: 0.35, ease }}
        style={{ transformOrigin: '147px 64px' }}
      />
      {/* Sticky notes */}
      <motion.g
        animate={{ y: hovered ? -6 : 0, rotate: hovered ? -5 : -2 }}
        transition={{ duration: 0.32, ease }}
        style={{ transformOrigin: '64px 40px' }}
      >
        <rect x="44" y="20" width="36" height="28" rx="2" fill={ACCENT_SOFT} stroke={ACCENT} strokeOpacity="0.4" />
        <rect x="52" y="26" width="20" height="3" rx="1.5" fill={ACCENT} />
        <rect x="52" y="34" width="14" height="3" rx="1.5" fill={NAVY} opacity="0.4" />
      </motion.g>
    </svg>
  );
};

/* ============================================================================
 * Detailed Product SVG Illustrations (supports angle=1 primary and angle=2 hover)
 * ============================================================================ */
export const ProductIllustration: React.FC<{
  illustrationKey: Product['illustration_key'];
  angle?: 1 | 2;
  className?: string;
}> = ({ illustrationKey, angle = 1, className = '' }) => {
  const tilted = angle === 2;

  return (
    <svg viewBox="0 0 320 240" className={className} fill="none" aria-hidden="true">
      {/* Warm paper backdrop with subtle dot pattern */}
      <rect width="320" height="240" fill={tilted ? NAVY_SOFT : PAPER_TINT} />
      {[40, 80, 120, 160, 200].map((y) =>
        [40, 80, 120, 160, 200, 240, 280].map((x) => (
          <circle
            key={`${x}-${y}`}
            cx={x}
            cy={y}
            r="1.3"
            fill={NAVY}
            opacity={tilted ? 0.14 : 0.1}
          />
        )),
      )}

      {/* Soft studio shadow */}
      <ellipse
        cx={tilted ? 168 : 160}
        cy={196}
        rx={98}
        ry={14}
        fill={PAPER_SHADOW}
        opacity={0.75}
      />

      <g
        transform={tilted ? 'translate(160 120) rotate(-7) scale(1.04) translate(-160 -120)' : undefined}
      >
        {illustrationKey === 'paper' && (
          <>
            {/* Back loose sheets */}
            <rect x="84" y="42" width="144" height="148" rx="4" fill={PAPER_BRIGHT} stroke={LINE} strokeWidth="1.5" transform="rotate(-4 156 116)" />
            {/* Main pad */}
            <rect x="92" y="38" width="140" height="150" rx="5" fill={PAPER_BRIGHT} stroke={NAVY} strokeWidth="1.6" />
            {/* Gummed top binding */}
            <rect x="92" y="38" width="140" height="24" rx="4" fill={NAVY} />
            <rect x="92" y="56" width="140" height="6" fill={ACCENT} />
            {/* Archival grid */}
            <g stroke={NAVY} strokeOpacity="0.16" strokeWidth="1">
              {[78, 96, 114, 132, 150, 168].map((y) => (
                <line key={y} x1="106" y1={y} x2="218" y2={y} />
              ))}
              {[112, 130, 148, 166, 184, 202].map((x) => (
                <line key={x} x1={x} y1="68" x2={x} y2="178" />
              ))}
            </g>
            {/* Washi corner tab */}
            <rect x="190" y="28" width="44" height="16" rx="2" fill={ACCENT_SOFT} stroke={ACCENT} strokeOpacity="0.45" strokeDasharray="3 2" transform="rotate(8 212 36)" />
            {tilted && (
              <path d="M126 114L154 98L182 128L206 90" stroke={ACCENT} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            )}
          </>
        )}

        {illustrationKey === 'ink' && (
          <>
            {/* Glass bottle */}
            <rect x="108" y="88" width="104" height="98" rx="14" fill={PAPER_BRIGHT} stroke={NAVY} strokeWidth="2" />
            <rect x="118" y="102" width="84" height="74" rx="8" fill={NAVY} />
            {/* Glass reflection */}
            <rect x="124" y="108" width="10" height="60" rx="5" fill={PAPER_BRIGHT} opacity="0.2" />
            {/* Ribbed cap */}
            <rect x="132" y="48" width="56" height="40" rx="5" fill={NAVY_DEEP} />
            {[140, 148, 156, 164, 172, 180].map((x) => (
              <line key={x} x1={x} y1="50" x2={x} y2="86" stroke={PAPER_BRIGHT} strokeOpacity="0.22" strokeWidth="1.5" />
            ))}
            <rect x="128" y="82" width="64" height="8" rx="3" fill={ACCENT} />
            {/* Label */}
            <rect x="130" y="118" width="60" height="42" rx="3" fill={PAPER} />
            <rect x="136" y="126" width="48" height="4" rx="2" fill={NAVY} />
            <rect x="142" y="136" width="36" height="4" rx="2" fill={ACCENT} />
            <rect x="148" y="146" width="24" height="3" rx="1.5" fill={NAVY} opacity="0.45" />
            {/* Ink drops */}
            <circle cx="236" cy="166" r="10" fill={NAVY} opacity="0.9" />
            <circle cx="250" cy="148" r="5" fill={ACCENT} />
            {tilted && <circle cx="88" cy="158" r="7" fill={ACCENT} opacity="0.85" />}
          </>
        )}

        {illustrationKey === 'ruler' && (
          <>
            {/* Architectural drafting ruler */}
            <rect x="36" y="96" width="248" height="52" rx="5" fill={NAVY_DEEP} />
            <rect x="36" y="96" width="248" height="8" rx="3" fill={ACCENT} />
            {/* Beveled highlight */}
            <rect x="40" y="138" width="240" height="6" rx="2" fill={NAVY_MID} opacity="0.55" />
            {/* Laser etched millimeter marks */}
            <g stroke={PAPER} strokeWidth="1.5">
              {Array.from({ length: 21 }).map((_, idx) => {
                const x = 52 + idx * 10.8;
                const h = idx % 5 === 0 ? 22 : idx % 2 === 0 ? 15 : 10;
                return <line key={x} x1={x} y1="104" x2={x} y2={104 + h} opacity={idx % 5 === 0 ? 1 : 0.65} />;
              })}
            </g>
            {/* Hanging hole */}
            <circle cx="52" cy="130" r="4" fill={PAPER_TINT} />
            {/* Companion drafting triangle */}
            <path d="M196 52L252 94H196V52Z" fill={ACCENT_SOFT} stroke={ACCENT} strokeWidth="2" opacity={tilted ? 1 : 0.9} />
            <path d="M206 68L228 84H206V68Z" fill={PAPER_TINT} stroke={ACCENT} strokeWidth="1.2" />
          </>
        )}

        {illustrationKey === 'binder' && (
          <>
            <rect x="86" y="34" width="152" height="162" rx="8" fill={NAVY} />
            <rect x="86" y="34" width="32" height="162" rx="5" fill={NAVY_DEEP} />
            {/* Steel rings */}
            {[72, 102, 132, 162].map((y) => (
              <g key={y}>
                <circle cx="102" cy={y} r="9" fill={PAPER} stroke={LINE} strokeWidth="2" />
                <circle cx="102" cy={y} r="4.5" fill={ACCENT} />
              </g>
            ))}
            {/* Peeking paper tabs */}
            <rect x="234" y="54" width="14" height="28" rx="3" fill={ACCENT} />
            <rect x="234" y="88" width="14" height="28" rx="3" fill={PAPER_BRIGHT} stroke={LINE} />
            <rect x="234" y="122" width="14" height="28" rx="3" fill={ACCENT_SOFT} stroke={ACCENT} strokeOpacity="0.4" />
            {/* Front index label */}
            <rect x="136" y="64" width="76" height="44" rx="4" fill={PAPER} />
            <rect x="146" y="76" width="56" height="5" rx="2.5" fill={NAVY} />
            <rect x="146" y="88" width="36" height="4" rx="2" fill={ACCENT} />
            {/* Bottom metal corner guards */}
            <path d="M222 196H238V180" stroke={ACCENT_SOFT} strokeWidth="4" strokeLinecap="round" />
          </>
        )}

        {illustrationKey === 'eraser' && (
          <>
            {/* Main charcoal eraser */}
            <rect x="74" y="96" width="124" height="62" rx="8" fill={PAPER_BRIGHT} stroke={NAVY} strokeWidth="2" />
            {/* Paper sleeve */}
            <rect x="116" y="94" width="84" height="66" rx="4" fill={NAVY} />
            <rect x="116" y="94" width="10" height="66" fill={ACCENT} />
            <rect x="138" y="112" width="46" height="28" rx="3" fill={PAPER} />
            <rect x="146" y="120" width="30" height="4" rx="2" fill={NAVY} />
            <rect x="146" y="128" width="20" height="3" rx="1.5" fill={ACCENT} />
            {/* Second angled eraser in pack */}
            <g transform="rotate(14 218 118)">
              <rect x="190" y="98" width="56" height="40" rx="6" fill={NAVY_DEEP} />
              <rect x="206" y="98" width="28" height="40" fill={ACCENT_SOFT} />
            </g>
            {/* Hand-drawn pencil strokes */}
            <path d="M62 174C94 166 130 182 176 170" stroke={NAVY} strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" strokeDasharray="4 4" />
          </>
        )}

        {(illustrationKey === 'notebook' ||
          illustrationKey === 'pen' ||
          illustrationKey === 'planner' ||
          illustrationKey === 'markers' ||
          illustrationKey === 'organizer') && (
          <>
            <rect x="94" y="38" width="132" height="154" rx="8" fill={NAVY} />
            <rect x="94" y="38" width="20" height="154" rx="4" fill={NAVY_DEEP} />
            <rect x="198" y="38" width="8" height="154" fill={ACCENT} />
            <rect x="128" y="68" width="56" height="38" rx="4" fill={PAPER} />
            <rect x="136" y="80" width="40" height="4" rx="2" fill={NAVY} />
            <rect x="136" y="90" width="26" height="4" rx="2" fill={ACCENT} />
            <path d="M150 192V212L158 205L166 212V192H150Z" fill={ACCENT} />
          </>
        )}
      </g>
    </svg>
  );
};

/* ============================================================================
 * Auth Split Panel Illustration (Login & Register)
 * ============================================================================ */
export const AuthStudioIllustration: React.FC<{ mode: 'login' | 'register' }> = ({ mode }) => (
  <div className="bg-navy-grid relative flex h-full min-h-[300px] flex-col justify-between overflow-hidden rounded-[var(--radius-card)] p-8 text-[#FAF7F0] lg:p-10">
    {/* Washi tape top accent */}
    <div className="relative z-10 flex items-center justify-between gap-3">
      <span className="washi-tape text-xs font-bold">
        {mode === 'login' ? 'میز کار شما منتظر است' : 'دفتر جدید را باز کنید'}
      </span>
      <span className="h-3 w-3 rounded-full bg-accent" aria-hidden="true" />
    </div>

    {/* Central layered stationery desk artwork */}
    <div className="relative z-10 my-8 flex items-center justify-center">
      <svg viewBox="0 0 320 250" className="h-auto w-full max-w-[300px]" fill="none" aria-hidden="true">
        {/* Soft circle spotlight */}
        <circle cx="160" cy="128" r="102" fill={PAPER} opacity="0.06" />
        {/* Bottom lined sheet */}
        <motion.g
          animate={{ y: [0, -5, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        >
          <rect x="44" y="48" width="166" height="176" rx="10" fill={PAPER} transform="rotate(-7 127 136)" />
          {[80, 102, 124, 146, 168, 190].map((y) => (
            <line
              key={y}
              x1="62"
              y1={y}
              x2="190"
              y2={y}
              stroke={NAVY}
              strokeOpacity="0.16"
              strokeWidth="1.5"
              transform="rotate(-7 127 136)"
            />
          ))}
        </motion.g>
        {/* Main terracotta & cream journal */}
        <motion.g
          animate={{ y: [0, 4, 0] }}
          transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
        >
          <rect x="112" y="34" width="136" height="178" rx="10" fill={PAPER_BRIGHT} stroke={NAVY_DEEP} strokeWidth="2" />
          <rect x="112" y="34" width="22" height="178" rx="5" fill={ACCENT} />
          <rect x="152" y="64" width="72" height="44" rx="5" fill={NAVY_SOFT} />
          <rect x="162" y="76" width="52" height="6" rx="3" fill={NAVY} />
          <rect x="162" y="90" width="34" height="5" rx="2.5" fill={ACCENT} />
          {/* Wax seal badge */}
          <circle cx="218" cy="176" r="18" fill={ACCENT} />
          <circle cx="218" cy="176" r="13" stroke={PAPER} strokeOpacity="0.6" strokeWidth="1.4" strokeDasharray="3 2" />
          <path d="M212 176L216.5 180.5L225 171" stroke={PAPER} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </motion.g>
        {/* Diagonal fountain pen */}
        <motion.g
          animate={{ rotate: [-24, -20, -24] }}
          transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '96px 134px' }}
        >
          <rect x="84" y="42" width="20" height="118" rx="6" fill={NAVY_DEEP} stroke={PAPER} strokeOpacity="0.3" strokeWidth="1.5" />
          <rect x="84" y="96" width="20" height="8" fill={ACCENT} />
          <rect x="104" y="54" width="4" height="36" rx="2" fill={ACCENT} />
          <path d="M87 160H101L94 186L87 160Z" fill={PAPER} />
          <line x1="94" y1="162" x2="94" y2="181" stroke={ACCENT} strokeWidth="1.5" />
        </motion.g>
        {/* Bookmark ribbon peeking */}
        <path d="M174 212V238L182 230L190 238V212H174Z" fill={ACCENT} />
      </svg>
    </div>

    {/* Editorial copy */}
    <div className="relative z-10 space-y-2 border-t border-[#FAF7F0]/15 pt-5">
      <p className="text-lg font-bold leading-snug text-[#FAF7F0]">
        {mode === 'login'
          ? 'همه سفارش‌ها، نشانی‌ها و سبد خریدتان یکجا'
          : 'با ساخت حساب کاربری، خریدتان همیشه منظم می‌ماند'}
      </p>
      <p className="text-sm leading-relaxed text-[#E9EFF6]/85">
        {mode === 'login'
          ? 'ورود سریع به پیشخوان مشتری یا پنل مدیریت فروشگاه دفترک با شفافیت کامل در وضعیت سفارش‌ها.'
          : 'ثبت ساده نشانی‌های ارسال، مشاهده تاریخچه سفارش‌ها و پیگیری لحظه‌ای وضعیت پرداخت در محیط آزمایشی.'}
      </p>
    </div>
  </div>
);

/* ============================================================================
 * Layered Hero Desk Composition (combining warm-framed studio photo + floating SVG layers)
 * ============================================================================ */
export const HeroDeskComposition: React.FC<{ heroImage: string }> = ({ heroImage }) => (
  <div className="relative mx-auto w-full max-w-2xl px-1 py-4 sm:px-0 lg:py-2">
    {/* Back dot-grid notebook sheet (depth layer 1) */}
    <motion.div
      aria-hidden="true"
      initial={{ opacity: 0, rotate: -6, y: 18 }}
      animate={{ opacity: 1, rotate: -3.5, y: 0 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className="bg-dot-grid absolute -bottom-1 right-0 left-4 top-5 rounded-[1rem] border border-line-strong/80 shadow-[var(--shadow-card)] sm:-bottom-3 sm:-right-3 sm:left-6 sm:top-6"
    />

    {/* Accent terracotta backing card (depth layer 2) */}
    <motion.div
      aria-hidden="true"
      initial={{ opacity: 0, rotate: 5, y: 14 }}
      animate={{ opacity: 1, rotate: 2.5, y: 0 }}
      transition={{ duration: 0.75, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
      className="absolute -left-2 bottom-4 right-8 top-1 rounded-[1rem] bg-navy shadow-[var(--shadow-lift)]"
    />

    {/* Main framed desk print */}
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.7, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
      className="photo-warm-frame relative z-10 overflow-hidden rounded-[1rem] border-[6px] border-surface shadow-[var(--shadow-lift)]"
    >
      <img
        src={heroImage}
        alt="میز کار با دفتر کتان سرمه‌ای، خودنویس فلزی و ابزار معماری"
        referrerPolicy="no-referrer"
        className="aspect-[16/11] w-full object-cover sm:h-[360px] sm:aspect-auto"
      />
      {/* Warm paper corner wash for palette harmony */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-navy/15 via-transparent to-accent/10"
      />
    </motion.div>

    {/* Top-right floating washi tape label */}
    <motion.div
      initial={{ opacity: 0, y: -12, rotate: -6 }}
      animate={{ opacity: 1, y: 0, rotate: -3 }}
      transition={{ duration: 0.6, delay: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className="washi-tape pointer-events-none absolute -top-2 right-5 z-20 text-xs font-bold sm:right-8"
    >
      منتخب دفترک
    </motion.div>

    {/* Floating mini fountain pen illustration card (bottom-left) */}
    <motion.div
      aria-hidden="true"
      initial={{ opacity: 0, y: 18, rotate: 6 }}
      animate={{ opacity: 1, y: [0, -6, 0], rotate: [2, 0.5, 2] }}
      transition={{
        opacity: { duration: 0.5, delay: 0.4 },
        y: { duration: 5.5, repeat: Infinity, ease: 'easeInOut', delay: 0.6 },
        rotate: { duration: 5.5, repeat: Infinity, ease: 'easeInOut', delay: 0.6 },
      }}
      className="pointer-events-none absolute -bottom-4 left-2 z-20 hidden w-28 overflow-hidden rounded-[var(--radius-inner)] border border-line bg-surface p-2 shadow-[var(--shadow-lift)] sm:block lg:-left-5"
    >
      <svg viewBox="0 0 110 72" fill="none" className="h-auto w-full">
        <rect width="110" height="72" rx="6" fill={PAPER_TINT} />
        <g transform="rotate(-14 55 36)">
          <rect x="20" y="29" width="54" height="14" rx="4" fill={NAVY} />
          <rect x="52" y="29" width="6" height="14" fill={ACCENT} />
          <path d="M74 30L92 36L74 42V30Z" fill={PAPER_BRIGHT} stroke={ACCENT} strokeWidth="1.5" />
          <circle cx="80" cy="36" r="1.4" fill={NAVY} />
        </g>
        <circle cx="96" cy="54" r="3.5" fill={ACCENT} />
      </svg>
    </motion.div>

    {/* Floating bookmark ribbon tag (top-left) */}
    <motion.div
      aria-hidden="true"
      initial={{ opacity: 0, y: -14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay: 0.42, ease: [0.22, 1, 0.36, 1] }}
      className="bookmark-badge pointer-events-none absolute -top-2 left-6 z-20 flex flex-col items-center bg-accent px-3 pt-2 text-[11px] font-bold text-white shadow-[var(--shadow-card)]"
    >
      <span>کاغذ</span>
      <span>آرشیوی</span>
    </motion.div>
  </div>
);
