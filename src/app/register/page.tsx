"use client";

import { useAuth } from "@/lib/auth-client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api-error";
import { MIN_USER_PASSWORD_LENGTH } from "@/lib/passwords";
import Link from "next/link";

export default function RegisterPage() {
  const { register } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await register(email, password);
      setSubmitted(true);
    } catch (registerError) {
      setError(
        registerError instanceof ApiError
          ? registerError.message
          : "Registrierung fehlgeschlagen",
      );
    } finally {
      setLoading(false);
    }
  }

  if (submitted) {
    return (
      <div className="max-w-sm mx-auto space-y-4 text-center">
        <h1 className="text-2xl font-semibold">Registrierung eingegangen</h1>
        <p className="text-sm text-muted-foreground">
          Ihr Konto wurde angelegt und wartet auf Freischaltung durch die
          Administration. Sobald es freigeschaltet ist, können Sie sich
          anmelden.
        </p>
        <Link className="underline text-sm" href="/login">
          Zur Anmeldung
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-sm mx-auto">
      <h1 className="text-2xl font-semibold mb-4 text-center">Registrierung</h1>
      <p className="mb-4 text-sm text-muted-foreground text-center">
        Neue Konten werden von der Administration freigeschaltet.
      </p>
      <form onSubmit={onSubmit} className="space-y-4 flex-col items-end">
        <Input
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          type="email"
          required
        />
        <Input
          placeholder="Passwort"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          type="password"
          minLength={MIN_USER_PASSWORD_LENGTH}
          required
        />
        <p className="text-xs text-muted-foreground">
          Mindestens {MIN_USER_PASSWORD_LENGTH} Zeichen.
        </p>
        {error && (
          <p className="text-red-700 dark:text-red-300 text-sm">{error}</p>
        )}
        <Button
          type="submit"
          disabled={loading}
          className="w-full cursor-pointer"
        >
          {loading ? "Konto wird erstellt..." : "Konto erstellen"}
        </Button>
      </form>
      <p className="mt-4 text-sm">
        Haben Sie bereits ein Konto?{" "}
        <Link className="underline" href="/login">
          Anmelden
        </Link>
      </p>
    </div>
  );
}
