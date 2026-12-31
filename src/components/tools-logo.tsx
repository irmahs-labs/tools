/**
 * The app's own icon, a coral toolbox: the same picture as its icon on
 * irmahs.dev's desktop (IrmaOS), and the favicon.
 */
export const ToolsLogo = ({ size = 40 }: { size?: number }) => (
  <img src="/favicon.png" alt="" width={size} height={size} />
);
