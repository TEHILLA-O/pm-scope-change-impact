"use client";

import { useEffect } from "react";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    fetch("/api/client-error", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "A page failed to render." }),
    }).catch(() => undefined);
  }, []);

  return (
    <div className="mx-auto max-w-lg py-16">
      <p className="text-sm text-muted">Something failed</p>
      <h1 className="mt-2 font-serif text-4xl">This page could not be shown.</h1>
      <p className="mt-3 text-sm leading-6 text-muted">The desk is still up. Try the page again.</p>
      <button type="button" onClick={reset} className="press mt-6 h-10 rounded-full bg-navy px-4 text-sm font-medium text-white">
        Try again
      </button>
    </div>
  );
}
