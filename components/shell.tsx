"use client";

import { Menu, Plus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { signOut } from "@/lib/actions";
import { cn } from "@/lib/cn";

const links = [
  { href: "/", label: "Desk" },
  { href: "/requests", label: "Requests" },
  { href: "/projects", label: "Projects" },
  { href: "/approvals", label: "Approvals" },
  { href: "/audit", label: "Audit" },
  { href: "/method", label: "Method" },
  { href: "/integrations", label: "Connections" },
];

function Mark() {
  return (
    <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden="true">
      <rect width="32" height="32" rx="10" fill="#e08a1e" />
      <circle cx="16" cy="16" r="7" fill="none" stroke="#17233a" strokeWidth="2" />
      <circle cx="16" cy="16" r="2" fill="#17233a" />
    </svg>
  );
}

function NavLinks({
  pathname,
  incoming,
  onNavigate,
}: {
  pathname: string;
  incoming: number;
  onNavigate?: () => void;
}) {
  return (
    <nav className="flex flex-col gap-1">
      {links.map((link) => {
        const current = link.href === "/" ? pathname === "/" : pathname === link.href || pathname.startsWith(`${link.href}/`);
        return (
          <Link
            key={link.href}
            href={link.href}
            onClick={onNavigate}
            aria-current={current ? "page" : undefined}
            className={cn(
              "flex items-center justify-between rounded-2xl px-3 py-2 text-sm",
              current ? "bg-white/10 text-white" : "text-white/70",
            )}
          >
            <span>{link.label}</span>
            {link.href === "/approvals" && incoming > 0 ? (
              <span className="rounded-full bg-amber px-2 py-0.5 text-xs font-medium text-navy">{incoming}</span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}

function AccessBanner({
  access,
}: {
  access: { mode: "read_only" | "sign_in"; role: "admin" | "reviewer" | null };
}) {
  if (access.mode === "read_only") {
    return (
      <p className="border-b border-line bg-amber-soft px-4 py-2 text-sm leading-6 text-ink" role="status">
        Read only demo. You can look through the sample studio. A new request previews the reading and is not saved.
      </p>
    );
  }
  if (!access.role) {
    return (
      <p className="border-b border-line bg-amber-soft px-4 py-2 text-sm leading-6 text-ink" role="status">
        Sign in to record a decision or send a draft.{" "}
        <Link href="/login" className="underline decoration-line underline-offset-4">
          Sign in
        </Link>
      </p>
    );
  }
  return (
    <p className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-[#f7f3eb] px-4 py-2 text-sm text-ink" role="status">
      <span>Signed in as {access.role === "admin" ? "admin" : "reviewer"}.</span>
      <form action={signOut}>
        <button type="submit" className="underline decoration-line underline-offset-4">
          Sign out
        </button>
      </form>
    </p>
  );
}

export function Shell({
  children,
  incoming,
  access,
}: {
  children: React.ReactNode;
  incoming: number;
  access: { mode: "read_only" | "sign_in"; role: "admin" | "reviewer" | null };
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="sticky top-0 hidden h-screen flex-col bg-navy px-4 py-5 text-white lg:flex">
        <Link href="/" className="mb-8 flex items-center gap-3 px-2">
          <Mark />
          <span>
            <span className="block font-serif text-lg leading-none">Harbor Pine</span>
            <span className="mt-1 block text-xs text-white/60">Scope desk</span>
          </span>
        </Link>
        <NavLinks pathname={pathname} incoming={incoming} />
        {access.mode === "sign_in" && !access.role ? (
          <Link href="/login" className="mt-4 rounded-2xl px-3 py-2 text-sm text-white/80">
            Sign in
          </Link>
        ) : null}
        <Link
          href="/requests/new"
          className="press mt-auto flex h-10 items-center justify-center gap-2 rounded-full bg-amber text-sm font-medium text-navy"
        >
          <Plus className="h-4 w-4" />
          New request
        </Link>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-[#f3f0e8]/90 px-4 py-3 backdrop-blur lg:hidden">
          <button
            type="button"
            className="press flex h-10 w-10 items-center justify-center rounded-full border border-line bg-card"
            aria-label="Open menu"
            onClick={() => setOpen(true)}
          >
            <Menu className="h-4 w-4" />
          </button>
          <Link href="/" className="font-serif text-lg">
            Harbor Pine
          </Link>
          <Link
            href="/requests/new"
            className="press flex h-10 w-10 items-center justify-center rounded-full bg-navy text-white"
            aria-label="New request"
          >
            <Plus className="h-4 w-4" />
          </Link>
        </header>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent side="left" title="Menu" description="Move around the scope desk.">
            <div className="mb-6 flex items-center gap-3">
              <Mark />
              <span className="font-serif text-lg">Harbor Pine</span>
            </div>
            <NavLinks pathname={pathname} incoming={incoming} onNavigate={() => setOpen(false)} />
          </DialogContent>
        </Dialog>
        <AccessBanner access={access} />
        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
