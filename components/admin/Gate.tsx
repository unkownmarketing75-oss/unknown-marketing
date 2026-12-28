/** Shown instead of page data. Pages check the session themselves before loading anything. */
export function SignedOut() {
  return (
    <p className="text-charcoal/55">
      Your session ended. <a className="underline" href="/admin">Sign in again</a>.
    </p>
  );
}

export function NoAccess() {
  return <p className="text-charcoal/55">This page is for managers.</p>;
}
