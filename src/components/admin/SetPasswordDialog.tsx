"use client";

import { useEffect, useState } from "react";
import type { AdminUser } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { MIN_ADMIN_PASSWORD_LENGTH } from "@/lib/passwords";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type SetPasswordDialogProps = {
  user: AdminUser | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (userId: number, password: string) => Promise<void>;
};

export function SetPasswordDialog({
  user,
  open,
  onOpenChange,
  onSubmit,
}: SetPasswordDialogProps) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPassword("");
    setError(null);
  }, [open]);

  const canSubmit =
    user !== null && password.length >= MIN_ADMIN_PASSWORD_LENGTH && !isSaving;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user || !canSubmit) return;

    setIsSaving(true);
    setError(null);
    try {
      await onSubmit(user.id, password);
      onOpenChange(false);
    } catch (saveError) {
      setError(
        saveError instanceof ApiError
          ? saveError.message
          : "Passwort konnte nicht gesetzt werden",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Passwort setzen</DialogTitle>
          <DialogDescription>
            Neues Passwort für {user?.email}. Teilen Sie es der Person mit; sie
            kann es danach unter Profil ändern.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => void handleSubmit(event)}
          className="space-y-4"
        >
          <div className="space-y-2">
            <Label htmlFor="set-user-password">Neues Passwort</Label>
            <Input
              id="set-user-password"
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
              {isSaving ? "Wird gespeichert..." : "Passwort setzen"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
