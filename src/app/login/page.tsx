"use client";

import { useAuth } from "@/lib/auth-client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api-error";
import Link from "next/link";

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
      router.push("/");
    } catch (loginError) {
      setError(
        loginError instanceof ApiError && loginError.code === "PENDING_APPROVAL"
          ? loginError.message
          : "Ungültige Anmeldedaten",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-sm mx-auto">
      <h1 className="text-2xl font-semibold mb-4 text-center">Anmeldung</h1>
      <form onSubmit={onSubmit} className="space-y-4 flex flex-col items-end">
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
          required
        />
        {error && (
          <p className="text-red-700 dark:text-red-300 text-sm">{error}</p>
        )}
        <Button
          type="submit"
          disabled={loading}
          className="w-full cursor-pointer"
        >
          {loading ? "Anmeldung läuft..." : "Anmelden"}
        </Button>
      </form>
      <p className="mt-4 text-sm">
        Noch kein Konto?{" "}
        <Link className="underline" href="/register">
          Registrieren
        </Link>
      </p>
    </div>
  );
}
