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
      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card p-3 sm:p-4"
    >
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Vorheriges Jahr"
          title="Vorheriges Jahr"
          disabled={disabled || parseYear(year - 1) === null}
          onClick={() => onYearChange(year - 1)}
        >
          <ChevronLeft aria-hidden="true" />
        </Button>
        <h3
          className="min-w-16 text-center text-lg font-semibold"
          aria-live="polite"
        >
          {year}
        </h3>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Nächstes Jahr"
          title="Nächstes Jahr"
          disabled={disabled || parseYear(year + 1) === null}
          onClick={() => onYearChange(year + 1)}
        >
          <ChevronRight aria-hidden="true" />
        </Button>
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={disabled || year === currentYear}
        onClick={() => onYearChange(currentYear)}
      >
        Aktuelles Jahr
      </Button>
    </section>
  );
}
