import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg py-16">
      <p className="text-sm text-muted">Missing page</p>
      <h1 className="mt-2 font-serif text-4xl">That page is not on this desk.</h1>
      <Link href="/" className="mt-6 inline-flex text-sm underline decoration-line underline-offset-4">
        Back to the desk
      </Link>
    </div>
  );
}
