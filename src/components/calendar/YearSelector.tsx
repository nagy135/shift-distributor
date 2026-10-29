import { Button } from "@/components/ui/button";
import { parseYear } from "@/lib/dates";
import { ChevronLeft, ChevronRight } from "lucide-react";

type YearSelectorProps = {
  year: number;
  onYearChange: (year: number) => void;
  disabled?: boolean;
};

export function YearSelector({
  year,
  onYearChange,
  disabled = false,
}: YearSelectorProps) {
  const currentYear = new Date().getFullYear();

  return (
    <section
      aria-label="Jahresauswahl"
      className="flex flex-wrap items-center justify-between gap-2"
    >
      <div className="flex items-center gap-2 sm:gap-3">
        <div className="flex shrink-0 items-center rounded-md border bg-card">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 rounded-r-none sm:size-9"
            aria-label="Vorheriges Jahr"
            title="Vorheriges Jahr"
            disabled={disabled || parseYear(year - 1) === null}
            onClick={() => onYearChange(year - 1)}
          >
            <ChevronLeft aria-hidden="true" />
          </Button>
          <span className="h-5 w-px bg-border" aria-hidden="true" />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 rounded-l-none sm:size-9"
            aria-label="Nächstes Jahr"
            title="Nächstes Jahr"
            disabled={disabled || parseYear(year + 1) === null}
            onClick={() => onYearChange(year + 1)}
          >
            <ChevronRight aria-hidden="true" />
          </Button>
        </div>
        <h3
          className="text-xl font-bold tracking-tight sm:text-2xl"
          aria-live="polite"
        >
          {year}
        </h3>
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="shadow-none sm:h-9"
        disabled={disabled || year === currentYear}
        onClick={() => onYearChange(currentYear)}
      >
        Aktuelles Jahr
      </Button>
    </section>
  );
}
