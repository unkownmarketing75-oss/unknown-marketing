/**
 * Soft page enter. Pure CSS so server-rendered content paints without waiting for JS.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
