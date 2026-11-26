"use client";

import {
  CalendarDays,
  CalendarOff,
  ChevronRight,
  Settings2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Doctor, Shift } from "@/lib/api";
import {
  getDoctorShiftCount,
  matchesDoctorSearch,
  type DoctorSort,
} from "@/components/doctors/utils";

import {
  DoctorSortControls,
  doctorListGridClassName,
} from "./DoctorSortControls";

type DoctorListProps = {
  sort?: DoctorSort;
  onSortChange?: (sort: DoctorSort) => void;
  doctors: Doctor[];
  shifts: Shift[];
  month: Date;
  onOpenShiftDetails: (doctor: Doctor) => void;
  onOpenUnavailable: (doctor: Doctor) => void;
  onOpenSettings: (doctor: Doctor) => void;
  showSettings?: boolean;
  searchQuery?: string;
  emptyMessage?: string;
};

export function DoctorList({
  sort,
  onSortChange,
  doctors,
  shifts,
  month,
  onOpenShiftDetails,
  onOpenUnavailable,
  onOpenSettings,
  showSettings = true,
  searchQuery = "",
  emptyMessage = "Keine Ärzte in dieser Auswahl.",
}: DoctorListProps) {
  const entries = doctors.map((doctor) => ({
    doctor,
    count: getDoctorShiftCount(doctor.id, shifts, month),
  }));
  const activeEntries = entries.filter(({ doctor }) => !doctor.disabled);
  const disabledEntries = entries.filter(({ doctor }) => doctor.disabled);
  const visibleActiveEntries = activeEntries.filter(({ doctor }) =>
    matchesDoctorSearch(doctor, searchQuery),
  );
  const visibleDisabledEntries = disabledEntries.filter(({ doctor }) =>
    matchesDoctorSearch(doctor, searchQuery),
  );
  const isSearching = searchQuery.trim().length > 0;

  function renderRow({ doctor, count }: (typeof entries)[number]) {
    return (
      <li
        key={doctor.id}
        className={`${doctorListGridClassName} border-b py-3 last:border-b-0 max-sm:py-[3px]`}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className="size-2.5 shrink-0 rounded-sm"
            style={{ backgroundColor: doctor.color || "#a3a3a3" }}
          />
          {showSettings ? (
            <button
              type="button"
              onClick={() => onOpenSettings(doctor)}
              title={`${doctor.name}: Einstellungen`}
              className={`min-w-0 cursor-pointer truncate rounded-sm text-left text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${doctor.disabled ? "text-muted-foreground" : ""}`}
            >
              {doctor.name}
            </button>
          ) : (
            <span className="truncate text-sm font-medium" title={doctor.name}>
              {doctor.name}
            </span>
          )}
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onOpenShiftDetails(doctor)}
          className="h-8 w-full gap-1.5 px-2 shadow-none sm:px-3"
          aria-label={`Dienste von ${doctor.name}: ${count} ${count === 1 ? "Dienst" : "Dienste"}`}
          title={`${count} ${count === 1 ? "Dienst" : "Dienste"} im ausgewählten Monat`}
        >
          <CalendarDays aria-hidden="true" />
          <span className="hidden sm:inline">Dienste</span>
          <span className="min-w-4 text-center tabular-nums">{count}</span>
        </Button>
        <div className="flex items-center justify-end gap-1 sm:gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenUnavailable(doctor)}
            className="size-8 p-0 shadow-none sm:w-auto sm:px-3"
            aria-label={`Dienstwünsche von ${doctor.name}`}
            title="Dienstwünsche"
          >
            <CalendarOff aria-hidden="true" />
            <span className="hidden sm:inline">Dienstwünsche</span>
          </Button>
          {showSettings && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8"
              onClick={() => onOpenSettings(doctor)}
              aria-label={`Einstellungen für ${doctor.name}`}
              title="Einstellungen"
            >
              <Settings2 aria-hidden="true" />
            </Button>
          )}
        </div>
      </li>
    );
  }

  return (
    <section
      aria-label="Dienstübersicht der Ärzte"
      className="rounded-xl border bg-card p-2 sm:p-4"
    >
      <div className="flex items-center justify-between gap-3 pb-3 max-sm:pb-1.5">
        <h2 className="text-sm font-semibold">Ärzte</h2>
        <p role="status" className="text-xs text-muted-foreground">
          {isSearching
            ? `${visibleActiveEntries.length} von ${activeEntries.length} aktiven Ärzten`
            : `${activeEntries.length} ${activeEntries.length === 1 ? "aktiver Arzt" : "aktive Ärzte"}`}
        </p>
      </div>
      {sort && onSortChange && (
        <DoctorSortControls
          sort={sort}
          onSortChange={onSortChange}
          alignWithActions
        />
      )}
      {visibleActiveEntries.length > 0 ? (
        <ul className="border-t">{visibleActiveEntries.map(renderRow)}</ul>
      ) : (
        <p className="border-t py-8 text-center text-sm text-muted-foreground">
          {isSearching
            ? "Keine aktiven Ärzte gefunden. Passen Sie die Suche an."
            : activeEntries.length === 0 && disabledEntries.length > 0
              ? "Keine aktiven Ärzte in dieser Auswahl."
              : emptyMessage}
        </p>
      )}
      {disabledEntries.length > 0 && (
        <details className="group mt-3 border-t pt-3 max-sm:mt-1.5 max-sm:pt-1">
          <summary className="flex min-h-8 cursor-pointer list-none flex-wrap items-center gap-2 rounded-sm text-xs text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
            <ChevronRight
              aria-hidden="true"
              className="size-4 group-open:rotate-90"
            />
            Deaktivierte Ärzte
            <span className="rounded-md bg-muted px-1.5 py-1">
              {disabledEntries.length}
            </span>
            {isSearching && (
              <span>({visibleDisabledEntries.length} Treffer)</span>
            )}
          </summary>
          {visibleDisabledEntries.length > 0 ? (
            <ul className="mt-2">{visibleDisabledEntries.map(renderRow)}</ul>
          ) : (
            <p className="py-4 text-sm text-muted-foreground">
              Keine deaktivierten Ärzte mit diesem Namen gefunden.
            </p>
          )}
        </details>
      )}
    </section>
  );
}
