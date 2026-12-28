import {
  WORK_ORDER_STATUS_META,
  type WorkOrderStatus,
} from "@/lib/constants";

export function StatusPill({
  status,
  short = false,
}: {
  status: WorkOrderStatus;
  short?: boolean;
}) {
  const meta = WORK_ORDER_STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${meta.badgeClass}`}
    >
      <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
      <span>{short ? meta.shortLabel : meta.label}</span>
    </span>
  );
}

export function LicensePlate({ plate }: { plate: string }) {
  return (
    <span className="plate-badge inline-flex items-center overflow-hidden rounded-md border border-slate-300 bg-white text-xs font-bold text-slate-900 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.6)]">
      <span className="flex h-full items-center bg-[#0f4c81] px-1.5 py-0.5 text-[9px] font-bold text-white">
        E
      </span>
      <span className="px-2 py-0.5 tracking-wider">{plate}</span>
    </span>
  );
}
