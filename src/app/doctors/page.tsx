"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { MonthSelector } from "@/components/MonthSelector";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useMonthStore } from "@/lib/month-store";
import type { Doctor } from "@/lib/api";
import { useDoctorsQueries } from "@/components/doctors/useDoctorsQueries";
import { AddDoctorDialog } from "@/components/doctors/AddDoctorDialog";
import { DoctorSortControls } from "@/components/doctors/DoctorSortControls";
import { DoctorList } from "@/components/doctors/DoctorList";
import { DoctorSettingsDialog } from "@/components/doctors/DoctorSettingsDialog";
import { UnavailableDatesDialog } from "@/components/doctors/UnavailableDatesDialog";
import { ShiftDetailsDialog } from "@/components/doctors/ShiftDetailsDialog";
import { exportDoctorShifts } from "@/components/doctors/export-doctor-shifts";
import {
  getDoctorShiftCount,
  matchesDoctorSearch,
  sortDoctors,
  type DoctorSort,
} from "@/components/doctors/utils";
import { useAuth } from "@/lib/auth-client";
import { isAssigner } from "@/lib/roles";
import { SHIFT_TYPES } from "@/lib/shifts";

export default function DoctorsPage() {
  const { user } = useAuth();
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isUnavailableDialogOpen, setIsUnavailableDialogOpen] = useState(false);
  const [isShiftDetailsDialogOpen, setIsShiftDetailsDialogOpen] =
    useState(false);
  const [isColorDialogOpen, setIsColorDialogOpen] = useState(false);
  const [oaOnly, setOaOnly] = useState(false);
  const [doctorSort, setDoctorSort] = useState<DoctorSort>({
    key: "name",
    direction: "asc",
  });
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const { month: selectedMonth, setMonth } = useMonthStore();
  const isShiftAssigner = isAssigner(user?.role);
  const {
    doctors,
    unavailableDates,
    unavailableDateLogs,
    isUnavailableDatesFetching,
    isUnavailableDateLogsFetching,
    allShifts,
    createDoctorMutation,
    updateUnavailableDatesMutation,
    updateDoctorMutation,
  } = useDoctorsQueries({
    selectedDoctorId: selectedDoctor?.id,
    canViewUnavailableLogs: isShiftAssigner,
    onDoctorCreated: () => setIsAddDialogOpen(false),
    onUnavailableUpdated: () => setIsUnavailableDialogOpen(false),
    onDoctorUpdated: () => setIsColorDialogOpen(false),
  });
  const currentDoctorId = user?.doctorId ?? null;

  const openUnavailableDialog = (doctor: Doctor) => {
    setSelectedDoctor(doctor);
    setIsUnavailableDialogOpen(true);
  };

  const openShiftDetailsDialog = (doctor: Doctor) => {
    setSelectedDoctor(doctor);
    setIsShiftDetailsDialogOpen(true);
  };

  const openColorDialog = (doctor: Doctor) => {
    setSelectedDoctor(doctor);
    setIsColorDialogOpen(true);
  };
  const handleAddDoctor = async (name: string) => {
    try {
      await createDoctorMutation.mutateAsync({ name });
    } catch (error) {
      console.error("Error adding doctor:", error);
    }
  };

  const handleUpdateUnavailableDates = async (dates: string[]) => {
    if (!selectedDoctor) return;

    try {
      await updateUnavailableDatesMutation.mutateAsync({
        doctorId: selectedDoctor.id,
        dates,
      });
    } catch (error) {
      console.error("Error updating unavailable dates:", error);
    }
  };

  const handleUpdateDoctorSettings = async (payload: {
    id: number;
    color: string | null;
    name: string;
    unavailableShiftTypes: string[];
    disabled: boolean;
    oa: boolean;
  }) => {
    try {
      await updateDoctorMutation.mutateAsync(payload);
    } catch (error) {
      console.error("Error updating doctor:", error);
    }
  };

  const handleExportDoctorShifts = async () => {
    if (!selectedDoctor) return;
    await exportDoctorShifts({
      doctor: selectedDoctor,
      month: selectedMonth,
      shifts: doctorPageShifts,
    });
  };

  const filteredDoctors = doctors.filter((doctor) => {
    if (!isShiftAssigner && doctor.disabled) {
      return false;
    }

    return oaOnly ? doctor.oa : !doctor.oa;
  });
  const doctorPageShifts = allShifts.filter((shift) =>
    SHIFT_TYPES.includes(shift.shiftType as (typeof SHIFT_TYPES)[number]),
  );

  const currentDoctor = useMemo(() => {
    const doctor =
      doctors.find((entry) => entry.id === currentDoctorId) ?? null;

    if (!isShiftAssigner && doctor?.disabled) {
      return null;
    }

    return doctor;
  }, [currentDoctorId, doctors, isShiftAssigner]);

  const sortedDoctors = useMemo(() => {
    const list = [...filteredDoctors];

    if (
      !isShiftAssigner &&
      currentDoctor &&
      !list.some((doctor) => doctor.id === currentDoctor.id)
    ) {
      list.push(currentDoctor);
    }

    return sortDoctors(list, doctorPageShifts, selectedMonth, doctorSort);
  }, [
    currentDoctor,
    filteredDoctors,
    isShiftAssigner,
    doctorPageShifts,
    selectedMonth,
    doctorSort,
  ]);

  useEffect(() => {
    if (!isShiftAssigner) {
      setSelectedDoctor(currentDoctor);
    }
  }, [currentDoctor, isShiftAssigner]);

  return (
    <div className="clinic-page space-y-6 max-sm:space-y-3">
      <MonthSelector ariaLabel="Ärztesteuerung">
        <div className="flex flex-wrap items-center gap-3 max-sm:gap-2">
          <div className="relative w-full max-sm:w-auto max-sm:flex-[1_1_116px] sm:mr-auto sm:max-w-sm">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground max-sm:left-2"
            />
            <Input
              ref={searchInputRef}
              type="search"
              aria-label="Ärzte nach Namen filtern"
              placeholder="Name suchen …"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              className="h-9 pr-9 pl-9 max-sm:h-8 max-sm:pr-8 max-sm:pl-7 max-sm:text-[13px] [&::-webkit-search-cancel-button]:appearance-none"
            />
            {searchQuery && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute top-1/2 right-1 size-7 -translate-y-1/2"
                aria-label="Suche zurücksetzen"
                onClick={() => {
                  setSearchQuery("");
                  searchInputRef.current?.focus();
                }}
              >
                <X aria-hidden="true" />
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2 max-sm:gap-1">
            <Label htmlFor="doctor-oa-filter" className="cursor-pointer">
              OA
            </Label>
            <Switch
              id="doctor-oa-filter"
              checked={oaOnly}
              onCheckedChange={setOaOnly}
            />
          </div>
          {isShiftAssigner && (
            <Button
              size="sm"
              className="ml-auto max-sm:ml-0 max-sm:px-2 max-sm:text-xs sm:ml-0"
              onClick={() => setIsAddDialogOpen(true)}
            >
              Arzt hinzufügen
            </Button>
          )}
        </div>
      </MonthSelector>
      <AddDoctorDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        onAddDoctor={handleAddDoctor}
        isSaving={createDoctorMutation.isPending}
      />

      {isShiftAssigner ? (
        <DoctorList
          doctors={sortedDoctors}
          sort={doctorSort}
          onSortChange={setDoctorSort}
          searchQuery={searchQuery}
          shifts={doctorPageShifts}
          month={selectedMonth}
          onOpenShiftDetails={openShiftDetailsDialog}
          onOpenUnavailable={openUnavailableDialog}
          onOpenSettings={openColorDialog}
        />
      ) : (
        <div className="grid gap-6 max-sm:gap-3 lg:grid-cols-[280px_minmax(0,1fr)]">
          <section className="rounded-lg border bg-card p-4 max-sm:p-2">
            <div className="mb-4 max-sm:mb-2">
              <h2 className="text-lg font-semibold">Ärzteliste</h2>
              <p className="text-sm text-muted-foreground">
                Ihr Eintrag ist hervorgehoben.
              </p>
            </div>

            <DoctorSortControls
              sort={doctorSort}
              onSortChange={setDoctorSort}
            />
            <div className="space-y-2 max-sm:space-y-1">
              {sortedDoctors.filter((doctor) =>
                matchesDoctorSearch(doctor, searchQuery),
              ).length === 0 && (
                <p role="status" className="py-4 text-sm text-muted-foreground">
                  Keine Ärzte gefunden. Passen Sie die Suche oder den OA-Filter
                  an.
                </p>
              )}
              {sortedDoctors.map((doctor, index) => {
                if (!matchesDoctorSearch(doctor, searchQuery)) return null;
                const isCurrentDoctor = doctor.id === currentDoctorId;
                const shiftCount = getDoctorShiftCount(
                  doctor.id,
                  doctorPageShifts,
                  selectedMonth,
                );

                return (
                  <div
                    key={doctor.id}
                    className={`flex items-center justify-between rounded-md border px-3 py-2 text-sm max-sm:px-2 max-sm:py-1 ${isCurrentDoctor ? "border-primary bg-primary/10" : "bg-background"}`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-5 text-xs text-muted-foreground">
                        {index + 1}.
                      </span>
                      <div>
                        <div className="font-medium">{doctor.name}</div>
                        {isCurrentDoctor && (
                          <div className="text-xs text-primary">Sie</div>
                        )}
                      </div>
                    </div>
                    <span className="text-sm text-muted-foreground">
                      {shiftCount}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="space-y-4 max-sm:space-y-2">
            <div>
              <h2 className="text-lg font-semibold">Meine Angaben</h2>
              <p className="text-sm text-muted-foreground">
                Hier pflegen Sie Ihre eigenen Dienstwünsche.
              </p>
            </div>

            {currentDoctor ? (
              <DoctorList
                doctors={[currentDoctor]}
                shifts={doctorPageShifts}
                month={selectedMonth}
                onOpenShiftDetails={openShiftDetailsDialog}
                onOpenUnavailable={openUnavailableDialog}
                onOpenSettings={openColorDialog}
                showSettings={false}
                emptyMessage=""
              />
            ) : (
              <div className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
                Ihrem Benutzer ist aktuell kein Arzt zugeordnet.
              </div>
            )}
          </section>
        </div>
      )}

      <DoctorSettingsDialog
        open={isColorDialogOpen}
        onOpenChange={setIsColorDialogOpen}
        doctor={selectedDoctor}
        onSave={handleUpdateDoctorSettings}
        isSaving={updateDoctorMutation.isPending}
      />

      <UnavailableDatesDialog
        open={isUnavailableDialogOpen}
        onOpenChange={setIsUnavailableDialogOpen}
        doctor={selectedDoctor}
        unavailableDates={unavailableDates}
        unavailableDateLogs={unavailableDateLogs}
        isFetching={isUnavailableDatesFetching}
        isLogsFetching={isUnavailableDateLogsFetching}
        month={selectedMonth}
        setMonth={setMonth}
        onSave={handleUpdateUnavailableDates}
        isSaving={updateUnavailableDatesMutation.isPending}
        canViewLogs={isShiftAssigner}
      />

      <ShiftDetailsDialog
        open={isShiftDetailsDialogOpen}
        onOpenChange={setIsShiftDetailsDialogOpen}
        doctor={selectedDoctor}
        month={selectedMonth}
        shifts={doctorPageShifts}
        onExport={handleExportDoctorShifts}
      />
    </div>
  );
}
