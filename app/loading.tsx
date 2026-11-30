export default function Loading() {
  return (
    <div className="space-y-3" role="status" aria-live="polite">
      <span className="sr-only">Loading the desk</span>
      <div className="h-8 w-48 rounded-full bg-[#e7e1d6]" />
      <div className="h-12 w-2/3 rounded-2xl bg-[#e7e1d6]" />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="h-32 rounded-card bg-[#e7e1d6]" />
        <div className="h-32 rounded-card bg-[#e7e1d6]" />
      </div>
    </div>
  );
}
