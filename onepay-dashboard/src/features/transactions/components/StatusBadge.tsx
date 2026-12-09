import { cn } from "../../../utils/cn";
import { statusConfig, UNKNOWN_STATUS_CLASS } from "../utils/statusConfig";

export default function StatusBadge({ status }: { status: string }) {
  const config = statusConfig[status];

  return (
    <span
      className={cn(
        "inline-block rounded-full px-2.5 py-0.5 text-xs font-medium",
        config?.className ?? UNKNOWN_STATUS_CLASS
      )}
    >
      {config?.label ?? status}
    </span>
  );
}
