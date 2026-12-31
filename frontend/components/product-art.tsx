type IllustrationKind = "paper" | "ink" | "ruler" | "binder" | "eraser" | "notebook" | "pen" | "planner" | "markers" | "organizer";

const colors = {
  paper: "#FAF7F0",
  bright: "#FFFDF8",
  tint: "#F2ECE0",
  shadow: "#DDD2BF",
  navy: "#1F3A5F",
  deep: "#162A46",
  mid: "#35547E",
  soft: "#E9EFF6",
  accent: "#C2410C",
  accentSoft: "#FBECE6",
  line: "#CBBFA9",
};

export function illustrationForCategory(category: string): IllustrationKind {
  const value = category.toLocaleLowerCase("fa");
  if (/کاغذ|برگه|paper/.test(value)) return "paper";
  if (/جوهر|مرکب|ink/.test(value)) return "ink";
  if (/خط.?کش|ترسیم|ruler|drawing/.test(value)) return "ruler";
  if (/کلاسور|زونکن|binder/.test(value)) return "binder";
  if (/پاک.?کن|eraser/.test(value)) return "eraser";
  if (/برنامه|پلنر|planner/.test(value)) return "planner";
  if (/ماژیک|هایلایتر|marker/.test(value)) return "markers";
  if (/میز|نظم.?دهنده|ارگانایزر|organizer/.test(value)) return "organizer";
  if (/قلم|خودنویس|خودکار|مداد|pen|writing/.test(value)) return "pen";
  if (/دفتر|notebook/.test(value)) return "notebook";
  return "notebook";
}

export function ProductArt({
  category,
  className = "",
  angle = 1,
}: {
  category: string;
  className?: string;
  angle?: 1 | 2;
}) {
  const kind = illustrationForCategory(category);
  const c = colors;

  return (
    <svg viewBox="0 0 320 240" className={className} fill="none" aria-hidden="true">
      <rect width="320" height="240" fill={angle === 2 ? c.soft : c.tint} />
      {[40, 80, 120, 160, 200].map((y) =>
        [40, 80, 120, 160, 200, 240, 280].map((x) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="1.3" fill={c.navy} opacity={angle === 2 ? 0.14 : 0.1} />
        )),
      )}
      <ellipse cx={angle === 2 ? 168 : 160} cy="198" rx="98" ry="14" fill={c.shadow} opacity=".75" />
      <g transform={angle === 2 ? "translate(160 120) rotate(-7) scale(1.04) translate(-160 -120)" : undefined}>
        {kind === "paper" && (
          <>
            <rect x="84" y="42" width="144" height="148" rx="4" fill={c.bright} stroke={c.line} strokeWidth="1.5" transform="rotate(-4 156 116)" />
            <rect x="92" y="38" width="140" height="150" rx="5" fill={c.bright} stroke={c.navy} strokeWidth="1.6" />
            <rect x="92" y="38" width="140" height="24" rx="4" fill={c.navy} />
            <rect x="92" y="56" width="140" height="6" fill={c.accent} />
            <g stroke={c.navy} strokeOpacity=".16" strokeWidth="1">
              {[78, 96, 114, 132, 150, 168].map((y) => <line key={`h${y}`} x1="106" y1={y} x2="218" y2={y} />)}
              {[112, 130, 148, 166, 184, 202].map((x) => <line key={`v${x}`} x1={x} y1="68" x2={x} y2="178" />)}
            </g>
            <rect x="190" y="28" width="44" height="16" rx="2" fill={c.accentSoft} stroke={c.accent} strokeOpacity=".45" strokeDasharray="3 2" transform="rotate(8 212 36)" />
          </>
        )}
        {kind === "ink" && (
          <>
            <rect x="108" y="88" width="104" height="98" rx="14" fill={c.bright} stroke={c.navy} strokeWidth="2" />
            <rect x="118" y="102" width="84" height="74" rx="8" fill={c.navy} />
            <rect x="124" y="108" width="10" height="60" rx="5" fill={c.bright} opacity=".2" />
            <rect x="132" y="48" width="56" height="40" rx="5" fill={c.deep} />
            {[140, 148, 156, 164, 172, 180].map((x) => <line key={x} x1={x} y1="50" x2={x} y2="86" stroke={c.bright} strokeOpacity=".22" strokeWidth="1.5" />)}
            <rect x="128" y="82" width="64" height="8" rx="3" fill={c.accent} />
            <rect x="130" y="118" width="60" height="42" rx="3" fill={c.paper} />
            <rect x="136" y="126" width="48" height="4" rx="2" fill={c.navy} />
            <rect x="142" y="136" width="36" height="4" rx="2" fill={c.accent} />
            <circle cx="236" cy="166" r="10" fill={c.navy} opacity=".9" />
            <circle cx="250" cy="148" r="5" fill={c.accent} />
          </>
        )}
        {kind === "ruler" && (
          <>
            <rect x="36" y="96" width="248" height="52" rx="5" fill={c.deep} />
            <rect x="36" y="96" width="248" height="8" rx="3" fill={c.accent} />
            <rect x="40" y="138" width="240" height="6" rx="2" fill={c.mid} opacity=".55" />
            <g stroke={c.paper} strokeWidth="1.5">
              {Array.from({ length: 21 }).map((_, i) => {
                const x = 52 + i * 10.8;
                const height = i % 5 === 0 ? 22 : i % 2 === 0 ? 15 : 10;
                return <line key={i} x1={x} y1="104" x2={x} y2={104 + height} opacity={i % 5 === 0 ? 1 : 0.65} />;
              })}
            </g>
            <path d="M196 52L252 94H196V52Z" fill={c.accentSoft} stroke={c.accent} strokeWidth="2" />
            <path d="M206 68L228 84H206V68Z" fill={c.tint} stroke={c.accent} strokeWidth="1.2" />
          </>
        )}
        {kind === "binder" && (
          <>
            <rect x="86" y="34" width="152" height="162" rx="8" fill={c.navy} />
            <rect x="86" y="34" width="32" height="162" rx="5" fill={c.deep} />
            {[72, 102, 132, 162].map((y) => <g key={y}><circle cx="102" cy={y} r="9" fill={c.paper} stroke={c.line} strokeWidth="2" /><circle cx="102" cy={y} r="4.5" fill={c.accent} /></g>)}
            <rect x="234" y="54" width="14" height="28" rx="3" fill={c.accent} />
            <rect x="234" y="88" width="14" height="28" rx="3" fill={c.bright} stroke={c.line} />
            <rect x="234" y="122" width="14" height="28" rx="3" fill={c.accentSoft} stroke={c.accent} strokeOpacity=".4" />
            <rect x="136" y="64" width="76" height="44" rx="4" fill={c.paper} />
            <rect x="146" y="76" width="56" height="5" rx="2.5" fill={c.navy} />
            <rect x="146" y="88" width="36" height="4" rx="2" fill={c.accent} />
          </>
        )}
        {kind === "eraser" && (
          <>
            <rect x="74" y="96" width="124" height="62" rx="8" fill={c.bright} stroke={c.navy} strokeWidth="2" />
            <rect x="116" y="94" width="84" height="66" rx="4" fill={c.navy} />
            <rect x="116" y="94" width="10" height="66" fill={c.accent} />
            <rect x="138" y="112" width="46" height="28" rx="3" fill={c.paper} />
            <rect x="146" y="120" width="30" height="4" rx="2" fill={c.navy} />
            <rect x="146" y="128" width="20" height="3" rx="1.5" fill={c.accent} />
            <g transform="rotate(14 218 118)"><rect x="190" y="98" width="56" height="40" rx="6" fill={c.deep} /><rect x="206" y="98" width="28" height="40" fill={c.accentSoft} /></g>
            <path d="M62 174C94 166 130 182 176 170" stroke={c.navy} strokeOpacity=".35" strokeWidth="2" strokeLinecap="round" strokeDasharray="4 4" />
          </>
        )}
        {kind === "pen" && (
          <>
            <rect x="122" y="36" width="24" height="124" rx="8" fill={c.navy} transform="rotate(24 134 98)" />
            <path d="M112 149 126 155 108 178 112 149Z" fill={c.bright} stroke={c.accent} strokeWidth="2" />
            <path d="M120 92h23" stroke={c.accent} strokeWidth="7" transform="rotate(24 131 95)" />
            <path d="M152 51v31" stroke={c.accent} strokeWidth="4" strokeLinecap="round" />
            <circle cx="212" cy="160" r="9" fill={c.accent} />
            <circle cx="232" cy="143" r="4" fill={c.navy} />
          </>
        )}
        {kind === "planner" && (
          <>
            <rect x="32" y="42" width="256" height="140" rx="9" fill={c.navy} />
            <rect x="40" y="48" width="116" height="126" rx="4" fill={c.bright} />
            <rect x="164" y="48" width="116" height="126" rx="4" fill={c.paper} />
            {[62, 84, 106, 128, 150].map((y) => <rect key={y} x="50" y={y} width="94" height="12" rx="3" fill={y === 84 ? c.accentSoft : c.soft} />)}
            {[64, 86, 108, 130, 152].map((y) => <circle key={y} cx="178" cy={y} r="2" fill={c.accent} />)}
            {[64, 86, 108, 130, 152].map((y) => <path key={y} d={`M190 ${y}h76`} stroke={c.navy} strokeOpacity=".25" strokeWidth="2" strokeLinecap="round" />)}
            {[58, 80, 102, 124, 146].map((y) => <rect key={y} x="154" y={y} width="12" height="5" rx="2" fill={c.accent} />)}
          </>
        )}
        {kind === "markers" && (
          <>
            <g transform="rotate(-12 105 120)"><rect x="72" y="44" width="28" height="122" rx="7" fill={c.navy} /><rect x="72" y="32" width="28" height="16" rx="4" fill={c.deep} /><rect x="78" y="76" width="16" height="48" rx="3" fill={c.bright} /></g>
            <g><rect x="110" y="36" width="30" height="130" rx="7" fill={c.accent} /><rect x="110" y="24" width="30" height="16" rx="4" fill="#9A3412" /><rect x="117" y="65" width="16" height="53" rx="3" fill={c.bright} /></g>
            <g transform="rotate(12 169 120)"><rect x="150" y="44" width="28" height="122" rx="7" fill={c.mid} /><rect x="150" y="32" width="28" height="16" rx="4" fill={c.navy} /><rect x="156" y="76" width="16" height="48" rx="3" fill={c.accentSoft} /></g>
            <rect x="55" y="171" width="150" height="9" rx="5" fill={c.accentSoft} />
          </>
        )}
        {(kind === "notebook" || kind === "organizer") && (
          <>
            {kind === "organizer" && <><rect x="48" y="102" width="224" height="76" rx="10" fill={c.deep} /><rect x="58" y="112" width="132" height="54" rx="5" fill={c.tint} /><rect x="200" y="112" width="60" height="54" rx="5" fill={c.navy} /></>}
            <rect x="94" y="38" width="132" height="154" rx="8" fill={c.navy} />
            <rect x="94" y="38" width="20" height="154" rx="4" fill={c.deep} />
            <rect x="198" y="38" width="8" height="154" fill={c.accent} />
            <rect x="128" y="68" width="56" height="38" rx="4" fill={c.paper} />
            <rect x="136" y="80" width="40" height="4" rx="2" fill={c.navy} />
            <rect x="136" y="90" width="26" height="4" rx="2" fill={c.accent} />
            <path d="M150 192V212L158 205L166 212V192H150Z" fill={c.accent} />
          </>
        )}
      </g>
    </svg>
  );
}

export function AuthArt({ className = "" }: { className?: string }) {
  const c = colors;
  return (
    <svg viewBox="0 0 320 250" className={className} fill="none" aria-hidden="true">
      <circle cx="160" cy="128" r="102" fill={c.paper} opacity=".08" />
      <g className="auth-sheet">
        <rect x="44" y="48" width="166" height="176" rx="10" fill={c.paper} transform="rotate(-7 127 136)" />
        {[80, 102, 124, 146, 168, 190].map((y) => (
          <line key={y} x1="62" y1={y} x2="190" y2={y} stroke={c.navy} strokeOpacity=".16" strokeWidth="1.5" transform="rotate(-7 127 136)" />
        ))}
      </g>
      <g className="auth-journal">
        <rect x="112" y="34" width="136" height="178" rx="10" fill={c.bright} stroke={c.deep} strokeWidth="2" />
        <rect x="112" y="34" width="22" height="178" rx="5" fill={c.accent} />
        <rect x="152" y="64" width="72" height="44" rx="5" fill={c.soft} />
        <rect x="162" y="76" width="52" height="6" rx="3" fill={c.navy} />
        <rect x="162" y="90" width="34" height="5" rx="2.5" fill={c.accent} />
        <circle cx="218" cy="176" r="18" fill={c.accent} />
        <circle cx="218" cy="176" r="13" stroke={c.paper} strokeOpacity=".6" strokeWidth="1.4" strokeDasharray="3 2" />
        <path d="M212 176 216.5 180.5 225 171" stroke={c.paper} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <g className="auth-pen">
        <rect x="84" y="42" width="20" height="118" rx="6" fill={c.deep} stroke={c.paper} strokeOpacity=".3" strokeWidth="1.5" />
        <rect x="84" y="96" width="20" height="8" fill={c.accent} />
        <rect x="104" y="54" width="4" height="36" rx="2" fill={c.accent} />
        <path d="M87 160h14l-7 26-7-26Z" fill={c.paper} />
        <path d="M94 162v19" stroke={c.accent} strokeWidth="1.5" />
      </g>
      <path d="M174 212v26l8-8 8 8v-26h-16Z" fill={c.accent} />
    </svg>
  );
}
