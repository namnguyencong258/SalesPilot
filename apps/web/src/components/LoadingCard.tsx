type LoadingCardProps = {
  label?: string;
};

export function LoadingCard({ label = "Loading..." }: LoadingCardProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-sm text-slate-500">{label}</p>
      <div className="mt-3 h-7 w-24 animate-pulse rounded bg-slate-200" />
    </div>
  );
}
