import type { Metadata } from "next";
import { Atkinson_Hyperlegible_Next } from "next/font/google";
import "./globals.css";
import "./clinic-roster.css";
import { QueryProvider } from "@/lib/providers";
import { Navigation } from "@/components/navigation";
import { ThemeScript } from "@/components/theme-script";
import { AuthProvider } from "@/lib/auth-client";
import { AuthGate } from "@/components/auth-gate";
import { Toaster } from "sonner";

// Distinguishes I/l and 0/O, so names like "Al Azraq" stay unambiguous.
const atkinson = Atkinson_Hyperlegible_Next({
  subsets: ["latin", "latin-ext"],
  variable: "--font-atkinson",
  // next/font has no fallback metrics for this family yet.
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: "Dienstplan",
  description: "Ärztliche Dienste und Einsatzpläne verwalten",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="de" suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body className={`${atkinson.variable} ${atkinson.className} clinic-app`}>
        <QueryProvider>
          <AuthProvider>
            <div className="min-h-screen bg-background">
              <header className="clinic-header border-b bg-card">
                <div className="container mx-auto px-4">
                  <Navigation />
                </div>
              </header>
              <main className="clinic-main container mx-auto px-4 py-6 sm:py-8">
                <AuthGate>{children}</AuthGate>
              </main>
              <Toaster richColors position="top-right" />
            </div>
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
