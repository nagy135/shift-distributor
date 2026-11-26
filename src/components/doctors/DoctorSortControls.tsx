import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DoctorSort } from "./utils";

type Props = {
  alignWithActions?: boolean;
  sort: DoctorSort;
  onSortChange: (sort: DoctorSort) => void;
};

export const doctorListGridClassName =
  "grid grid-cols-[minmax(0,1fr)_4.25rem_4.25rem] items-center gap-1.5 sm:grid-cols-[minmax(0,1fr)_7.5rem_11.5rem] sm:gap-4";

export function DoctorSortControls({
  sort,
  onSortChange,
  alignWithActions = false,
}: Props) {
  return (
    <div
      role="group"
      aria-label="Ärzte sortieren"
      className={`${alignWithActions ? doctorListGridClassName : "flex items-center justify-between gap-2"} border-t py-2 max-sm:py-0.5`}
    >
      {(
        [
          { key: "name", label: "Name" },
          { key: "count", label: "Dienste" },
        ] as const
      ).map(({ key, label }) => {
        const active = sort.key === key;
        const nextDirection = active
          ? sort.direction === "asc"
            ? "desc"
            : "asc"
          : key === "name"
            ? "asc"
            : "desc";
        const Icon = active
          ? sort.direction === "asc"
            ? ArrowUp
            : ArrowDown
          : ArrowUpDown;
        return (
          <Button
            key={key}
            type="button"
            variant="ghost"
            size="sm"
            className={`${active ? "text-primary" : "text-muted-foreground"} ${key === "name" ? "justify-self-start" : `${alignWithActions ? "w-full" : ""} px-1 text-xs sm:px-3 sm:text-sm`}`}
            aria-pressed={active}
            aria-label={`${label} ${nextDirection === "asc" ? "aufsteigend" : "absteigend"} sortieren`}
            title={
              active
                ? `${label}: ${sort.direction === "asc" ? "aufsteigend" : "absteigend"}`
                : `Nach ${label} sortieren`
            }
            onClick={() => onSortChange({ key, direction: nextDirection })}
          >
            {label}
            <Icon aria-hidden="true" />
          </Button>
        );
      })}
      <span className="sr-only" role="status">
        Sortiert nach {sort.key === "name" ? "Name" : "Diensten"},{" "}
        {sort.direction === "asc" ? "aufsteigend" : "absteigend"}.
      </span>
    </div>
  );
}
