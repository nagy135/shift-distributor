"use client";

import { format, isSameMonth } from "date-fns";
import { de } from "date-fns/locale";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMonthStore } from "@/lib/month-store";
import type { ReactNode } from "react";

type Props = {
  ariaLabel: string;
  children?: ReactNode;
};

export function MonthSelector({ ariaLabel, children }: Props) {
  const { month, prevMonth, nextMonth, setMonth } = useMonthStore();
  const isCurrentMonth = isSameMonth(month, new Date());

  return (
    <section
      aria-label={ariaLabel}
      className="clinic-month space-y-2 sm:space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
          <div className="flex shrink-0 items-center rounded-md border bg-card">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8 rounded-r-none sm:size-9"
              onClick={prevMonth}
              aria-label="Vorheriger Monat"
              title="Vorheriger Monat"
            >
              <ChevronLeft aria-hidden="true" />
            </Button>
            <span className="h-5 w-px bg-border" aria-hidden="true" />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8 rounded-l-none sm:size-9"
              onClick={nextMonth}
              aria-label="Nächster Monat"
              title="Nächster Monat"
            >
              <ChevronRight aria-hidden="true" />
            </Button>
          </div>
          <h2 className="min-w-0 truncate text-xl font-bold tracking-tight min-[360px]:text-2xl sm:text-3xl">
            {format(month, "MMMM yyyy", { locale: de })}
          </h2>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="px-2.5 shadow-none sm:h-9 sm:px-3.5"
          disabled={isCurrentMonth}
          onClick={() => setMonth(new Date())}
        >
          Heute
        </Button>
      </div>
      {children && <div>{children}</div>}
    </section>
  );
}
