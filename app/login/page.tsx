import { LoginForm } from "@/components/login-form";
import { authConfigured } from "@/lib/auth";

export const metadata = {
  title: "Sign in",
  description: "Sign in to record decisions on the Harbor Pine scope desk.",
};

export default function LoginPage() {
  const enabled = authConfigured();
  return (
    <div className="mx-auto max-w-md py-6">
      <p className="text-sm text-muted">Access</p>
      <h1 className="mt-2 font-serif text-4xl">Sign in</h1>
      <p className="mt-3 text-sm leading-6 text-muted">
        {enabled
          ? "Use the studio password. The session is kept in an httpOnly cookie and is not readable by page scripts."
          : "Sign in is off until an admin password is set. The public desk stays read only."}
      </p>
      {enabled ? <LoginForm /> : null}
    </div>
  );
}
