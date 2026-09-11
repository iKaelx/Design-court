import { C } from "./gameState";

export function GavelIcon({ size = 28, color = C.brassBright, style = {} }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" style={style}>
      <rect x="6" y="44" width="28" height="7" rx="1.5" transform="rotate(-38 6 44)" fill={color} />
      <rect x="26" y="10" width="16" height="16" rx="2" transform="rotate(-38 26 10)" fill={color} opacity="0.9" />
      <rect x="16" y="20" width="24" height="9" rx="1.5" transform="rotate(-38 16 20)" fill={color} opacity="0.75" />
      <rect x="38" y="48" width="24" height="6" rx="2" fill={color} opacity="0.6" />
    </svg>
  );
}

export function SealIcon({ size = 44 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none">
      <circle cx="50" cy="50" r="47" stroke={C.brassBright} strokeWidth="2.5" fill="none" />
      <circle cx="50" cy="50" r="39" stroke={C.brassBright} strokeWidth="1" fill="none" opacity="0.6" />
      <path
        d="M50 26v40M34 34h32M28 34l10 18h-8l-10-18zM72 34l10 18h-8l-10-18zM38 76c0 4 5 6 12 6s12-2 12-6"
        stroke={C.brassBright}
        strokeWidth="2.2"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
