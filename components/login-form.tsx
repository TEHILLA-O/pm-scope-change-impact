"use client";

import { useActionState } from "react";
import { signIn } from "@/lib/actions";
import { Button } from "@/components/ui/button";

export function LoginForm() {
  const [state, action, pending] = useActionState(
    async (_previous: { ok: false; error: string } | null, formData: FormData) => signIn(formData),
    null,
  );

  return (
    <form action={action} className="mt-6 space-y-3">
      <label className="block text-sm text-muted" htmlFor="password">
        Password
      </label>
      <input
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        className="h-10 w-full rounded-2xl border border-line bg-white px-3 text-sm text-ink"
      />
      {state?.error ? (
        <p role="alert" className="text-sm text-rose">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Checking" : "Sign in"}
      </Button>
    </form>
  );
}
