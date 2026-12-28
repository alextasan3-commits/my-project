export function BrandLogo({
  subtitle = false,
  compact = false,
}: {
  subtitle?: boolean;
  compact?: boolean;
}) {
  return (
    <div className="inline-flex items-center gap-2.5">
      <div
        className={`flex items-center justify-center rounded-xl bg-[#0f4c81] font-extrabold text-white shadow-sm ${
          compact ? "h-8 w-8 text-base" : "h-9 w-9 text-lg"
        }`}
        aria-hidden="true"
      >
        <span>K</span>
        <span className="-mt-3 ml-0.5 h-1.5 w-1.5 rounded-full bg-emerald-400" />
      </div>
      <div className="leading-tight">
        <div
          className={`font-bold tracking-tight text-slate-900 ${
            compact ? "text-base" : "text-lg"
          }`}
        >
          Kavanio
        </div>
        {subtitle && (
          <div className="text-xs font-medium text-slate-500">
            Tu coche. Bajo control.
          </div>
        )}
      </div>
    </div>
  );
}
