import "./home.css";

/** Posições e tempos fixos: a cena é sempre a mesma e não sorteia nada ao renderizar. */
const EMBERS = [
  { left: "6%", size: 5, drift: "30px", duration: "9s", delay: "0s" },
  { left: "17%", size: 3, drift: "-24px", duration: "12s", delay: "3.5s" },
  { left: "29%", size: 4, drift: "42px", duration: "10s", delay: "6s" },
  { left: "41%", size: 3, drift: "-18px", duration: "14s", delay: "1.5s" },
  { left: "56%", size: 5, drift: "26px", duration: "11s", delay: "4.5s" },
  { left: "68%", size: 3, drift: "-36px", duration: "9.5s", delay: "7.5s" },
  { left: "79%", size: 4, drift: "20px", duration: "13s", delay: "2.5s" },
  { left: "92%", size: 3, drift: "-28px", duration: "10.5s", delay: "5.5s" },
];

/** Brasas que sobem pela tela toda. */
export function Embers() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      {EMBERS.map((ember) => (
        <span
          key={ember.left}
          className="home-ember"
          style={
            {
              left: ember.left,
              width: ember.size,
              height: ember.size,
              "--drift": ember.drift,
              "--duration": ember.duration,
              "--delay": ember.delay,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

const COINS = [
  [62, 224], [88, 214], [112, 228], [136, 210], [158, 226], [184, 215], [208, 229], [232, 212],
  [256, 225], [282, 216], [306, 229], [334, 222], [100, 240], [146, 242], [196, 244], [246, 240], [296, 243],
];

const GLINTS = [
  { x: 112, y: 214, delay: "0s" },
  { x: 232, y: 198, delay: "1.4s" },
  { x: 306, y: 218, delay: "2.7s" },
];

/** O olho do dragão na escuridão, sobre o tesouro. Arte própria, feita em SVG. */
export function DragonLair({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 260" role="img" aria-label="O olho de um dragão vigia um monte de tesouro" className={className}>
      <defs>
        <radialGradient id="lair-glow">
          <stop offset="0%" stopColor="#f97316" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="lair-iris" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="45%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#7f1d1d" />
        </radialGradient>
        <linearGradient id="lair-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <clipPath id="lair-eye">
          <path d="M104 108 Q200 36 296 108 Q200 180 104 108 Z" />
        </clipPath>
      </defs>

      <ellipse className="home-glow" cx="200" cy="112" rx="190" ry="108" fill="url(#lair-glow)" />

      {/* Escamas em volta do olho */}
      <g fill="none" stroke="#7c2d12" strokeLinecap="round" strokeWidth="5">
        <path d="M70 108 Q200 -4 330 108" opacity="0.9" />
        <path d="M44 112 Q200 -48 356 112" opacity="0.5" />
        <path d="M88 130 Q200 212 312 130" opacity="0.7" />
        <path d="M62 142 Q200 252 338 142" opacity="0.35" />
        <path d="M130 38 l-14 -24 M170 24 l-6 -22 M230 24 l6 -22 M270 38 l14 -24" opacity="0.6" />
      </g>

      <g className="home-eyelids">
        <g clipPath="url(#lair-eye)">
          <rect x="100" y="40" width="200" height="140" fill="#450a0a" />
          <circle cx="200" cy="108" r="74" fill="url(#lair-iris)" />
          <g className="home-pupil">
            <path d="M200 50 Q222 108 200 166 Q178 108 200 50 Z" fill="#0c0502" />
            <circle cx="218" cy="84" r="7" fill="#fffbeb" opacity="0.9" />
          </g>
        </g>
        <path d="M104 108 Q200 36 296 108 Q200 180 104 108 Z" fill="none" stroke="#ea580c" strokeWidth="4" />
      </g>

      {/* Tesouro */}
      <g stroke="#78350f" strokeWidth="1.5" fill="url(#lair-gold)">
        {COINS.map(([x, y]) => (
          <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="20" ry="9" />
        ))}
      </g>
      <g stroke="#0f172a" strokeWidth="2" strokeLinejoin="round">
        <path d="M128 208 l12 -16 l14 16 l-13 17 z" fill="#38bdf8" />
        <path d="M258 214 l10 -14 l13 14 l-12 15 z" fill="#f43f5e" />
        <path d="M184 204 l-2 -28 l11 11 l9 -17 l9 17 l11 -11 l-2 28 z" fill="#fbbf24" />
      </g>
      <g fill="#fffbeb">
        {GLINTS.map((glint) => (
          <path
            key={glint.delay}
            className="home-glint"
            style={{ animationDelay: glint.delay }}
            d={`M${glint.x} ${glint.y - 12} l3 9 l9 3 l-9 3 l-3 9 l-3 -9 l-9 -3 l9 -3 z`}
          />
        ))}
      </g>
    </svg>
  );
}
