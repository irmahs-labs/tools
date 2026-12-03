/**
 * Dev Flashcards' icon: two cream cards, the front one marked with code
 * brackets, on a lime tile, in fixed Light Matcha colours like every
 * irmahs.dev app icon, with a `text` rim so its edge shows on either header.
 */
export const Logo = ({ size = 40 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
    <rect
      x="3"
      y="3"
      width="34"
      height="34"
      rx="9"
      fill="#d4dd9c"
      stroke="var(--text)"
      strokeWidth="1.5"
    />
    <rect
      x="13"
      y="8"
      width="18"
      height="13"
      rx="2"
      fill="#afc584"
      stroke="#2f3b34"
      strokeWidth="1.8"
    />
    <rect
      x="9"
      y="14"
      width="20"
      height="16"
      rx="2"
      fill="#fff3cf"
      stroke="#2f3b34"
      strokeWidth="1.8"
    />
    <path
      d="M15.5 19 L12.5 22 L15.5 25 M22.5 19 L25.5 22 L22.5 25 M20 18.5 L18 25.5"
      fill="none"
      stroke="#2f3b34"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
