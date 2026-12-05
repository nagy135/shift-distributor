"use client";

import { useEffect, useState } from "react";
import type { Doctor } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { MIN_ADMIN_PASSWORD_LENGTH } from "@/lib/passwords";
import {
  DEFAULT_USER_ROLE,
  ROLE_LABELS,
  USER_ROLES,
  type UserRole,
} from "@/lib/roles";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const UNASSIGNED_DOCTOR_VALUE = "none";

export type CreateUserPayload = {
  email: string;
  password: string;
  role: UserRole;
  admin: boolean;
  doctorId: number | null;
};

type CreateUserDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  doctors: Doctor[];
  isDoctorsLoading: boolean;
  onCreate: (payload: CreateUserPayload) => Promise<void>;
};

export function CreateUserDialog({
  open,
  onOpenChange,
  doctors,
  isDoctorsLoading,
  onCreate,
}: CreateUserDialogProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>(DEFAULT_USER_ROLE);
  const [doctorId, setDoctorId] = useState(UNASSIGNED_DOCTOR_VALUE);
  const [admin, setAdmin] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setEmail("");
    setPassword("");
    setRole(DEFAULT_USER_ROLE);
    setDoctorId(UNASSIGNED_DOCTOR_VALUE);
    setAdmin(false);
    setError(null);
  }, [open]);

  const canSubmit =
    email.trim().length > 0 &&
    password.length >= MIN_ADMIN_PASSWORD_LENGTH &&
    !isSaving;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;

    setIsSaving(true);
    setError(null);
    try {
      await onCreate({
        email: email.trim(),
        password,
        role,
        admin,
        doctorId:
          doctorId === UNASSIGNED_DOCTOR_VALUE ? null : Number(doctorId),
      });
      onOpenChange(false);
    } catch (createError) {
      setError(
        createError instanceof ApiError
          ? createError.message
          : "Benutzer konnte nicht angelegt werden",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Benutzer anlegen</DialogTitle>
          <DialogDescription>
            Teilen Sie E-Mail und Passwort der Person mit. Das Passwort kann
            danach unter Profil geändert werden.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => void handleSubmit(event)}
          className="space-y-4"
        >
          <div className="space-y-2">
            <Label htmlFor="create-user-email">E-Mail</Label>
            <Input
              id="create-user-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="off"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="create-user-password">Passwort</Label>
            <Input
              id="create-user-password"
              type="text"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="off"
              spellCheck={false}
              required
            />
            {password.length > 0 &&
              password.length < MIN_ADMIN_PASSWORD_LENGTH && (
                <p className="text-xs text-destructive">
                  Mindestens {MIN_ADMIN_PASSWORD_LENGTH} Zeichen erforderlich
                </p>
              )}
          </div>
          <div className="space-y-2">
            <Label>Rolle</Label>
            <Select
              value={role}
              onValueChange={(value) => setRole(value as UserRole)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Rolle auswählen" />
              </SelectTrigger>
              <SelectContent>
                {USER_ROLES.map((value) => (
                  <SelectItem key={value} value={value}>
                    {ROLE_LABELS[value]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Arzt</Label>
            <Select
              value={doctorId}
              onValueChange={setDoctorId}
              disabled={isDoctorsLoading}
            >
              <SelectTrigger>
                <SelectValue
                  placeholder={
                    isDoctorsLoading
                      ? "Ärzte werden geladen..."
                      : "Arzt auswählen"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={UNASSIGNED_DOCTOR_VALUE}>
                  Keine Zuordnung
                </SelectItem>
                {doctors.map((doctor) => (
                  <SelectItem key={doctor.id} value={String(doctor.id)}>
                    {doctor.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-3">
            <Switch
              id="create-user-admin"
              checked={admin}
              onCheckedChange={setAdmin}
            />
            <Label htmlFor="create-user-admin">
              Admin (Benutzerverwaltung)
            </Label>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => onOpenChange(false)}
            >
              Abbrechen
            </Button>
            <Button type="submit" disabled={!canSubmit}>
              {isSaving ? "Wird angelegt..." : "Anlegen"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
