/**
 * Do You Know Your UI Components?'s icon: a cream little window with a
 * toggle, a line of text and a pointer on a lime tile, in fixed Light Matcha
 * colours like every irmahs.dev app icon, with a `text` rim so its edge shows
 * on either header. It came with the quiz from Mini Games.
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
      x="9"
      y="10"
      width="22"
      height="20"
      rx="3.5"
      fill="#fff3cf"
      stroke="#2f3b34"
      strokeWidth="1.5"
    />
    <path d="M9.75 15H30.25" stroke="#2f3b34" strokeWidth="1.5" />
    <circle cx="13" cy="12.5" r="0.9" fill="#2f3b34" />
    <circle cx="16" cy="12.5" r="0.9" fill="#2f3b34" />
    <rect x="12.5" y="18.5" width="9" height="5" rx="2.5" fill="#afc584" />
    <circle cx="19" cy="21" r="2" fill="#2f3b34" />
    <rect x="12.5" y="25.5" width="15" height="2" rx="1" fill="#afc584" />
    <path
      d="M24 18.5l5 2-2.2.8-.8 2.2Z"
      fill="#2f3b34"
      stroke="#2f3b34"
      strokeWidth="1"
      strokeLinejoin="round"
    />
  </svg>
);
