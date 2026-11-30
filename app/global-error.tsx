"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#f3f0e8", color: "#1b2433", fontFamily: "Georgia, serif", padding: "48px 20px" }}>
        <h1 style={{ fontSize: "40px", fontWeight: 500 }}>The desk hit an unexpected error.</h1>
        <p style={{ fontFamily: "system-ui, sans-serif", lineHeight: 1.6 }}>Refresh the page, or try again.</p>
        <button
          type="button"
          onClick={reset}
          style={{ marginTop: "16px", height: "40px", borderRadius: "999px", border: 0, background: "#17233a", color: "#fff", padding: "0 16px" }}
        >
          Try again
        </button>
      </body>
    </html>
  );
}
