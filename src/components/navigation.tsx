"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CalendarClock } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuth } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { useApiClient } from "@/lib/use-api-client";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverClose,
} from "@/components/ui/popover";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ProfileModal } from "@/components/ProfileModal";
import { cn } from "@/lib/utils";

export function Navigation() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const { notificationsApi } = useApiClient();
  const queryClient = useQueryClient();
  const { data: notifications = [] } = useQuery({
    queryKey: ["notifications", "unread"],
    queryFn: () => notificationsApi.getUnread(),
    enabled: !!user,
  });
  const unreadCount = notifications.length;
  const markNotificationsMutation = useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications", "unread"] });
    },
  });
  const navItems = [
    { href: "/", label: "Kalender", active: pathname === "/" },
    {
      href: "/vacations",
      label: "Urlaub",
      active: pathname === "/vacations",
    },
    {
      href: "/night-shifts",
      label: "Nachtdienste",
      active: pathname === "/night-shifts",
    },
    { href: "/doctors", label: "Ärzte", active: pathname === "/doctors" },
  ];

  if (user?.admin) {
    navItems.push({
      href: "/admin/users",
      label: "Benutzer",
      active: pathname === "/admin/users",
    });
  }

  return (
    <nav className="clinic-nav flex flex-col">
      <div className="flex h-14 items-center justify-between gap-4 sm:h-16">
        <Link
          href="/"
          aria-label="Dienstplan – zum Kalender"
          className="clinic-brand inline-flex shrink-0 items-center gap-2.5 rounded-md py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground sm:size-9">
            <CalendarClock className="size-4 sm:size-5" aria-hidden="true" />
          </span>
          <h1 className="text-lg font-bold tracking-tight sm:text-xl">
            Dienstplan
          </h1>
        </Link>
        <div className="clinic-nav-controls flex h-full items-center gap-1">
          <div className="clinic-links mr-2 hidden h-full items-stretch md:flex">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={item.active ? "page" : undefined}
                className={cn(
                  "relative inline-flex items-center px-3 text-[15px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring lg:px-4",
                  "after:absolute after:inset-x-3 after:-bottom-px after:h-[3px] after:rounded-t-sm lg:after:inset-x-4",
                  item.active
                    ? "text-foreground after:bg-primary"
                    : "text-muted-foreground hover:text-foreground hover:after:bg-sheet-rule-strong",
                )}
              >
                {item.label}
              </Link>
            ))}
          </div>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                size="icon"
                variant="ghost"
                className="md:hidden"
                aria-label="Navigationsmenü öffnen"
              >
                <span className="flex flex-col gap-1">
                  <span className="h-0.5 w-4 rounded-full bg-current" />
                  <span className="h-0.5 w-4 rounded-full bg-current" />
                  <span className="h-0.5 w-4 rounded-full bg-current" />
                </span>
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-48 p-1">
              <div className="flex flex-col">
                {navItems.map((item) => (
                  <PopoverClose key={item.href} asChild>
                    <Button
                      asChild
                      size="sm"
                      variant={item.active ? "secondary" : "ghost"}
                      className="w-full justify-start"
                    >
                      <Link
                        href={item.href}
                        aria-current={item.active ? "page" : undefined}
                      >
                        {item.label}
                      </Link>
                    </Button>
                  </PopoverClose>
                ))}
              </div>
            </PopoverContent>
          </Popover>
          <div className="ml-1 border-l pl-1 md:pl-2">
            <ThemeToggle />
          </div>

          {user && (
            <div className="flex items-center gap-1">
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label="Urlaubsbenachrichtigungen"
                    className="relative"
                  >
                    <Bell className="h-4 w-4" />
                    {unreadCount > 0 && (
                      <span className="absolute -right-1 -top-1 min-w-[16px] rounded-full bg-red-300 px-1 text-[10px] font-semibold text-red-950 dark:bg-red-400/50 dark:text-red-50">
                        {unreadCount}
                      </span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-72 p-2">
                  <div className="px-2 py-1 text-sm font-semibold">
                    Benachrichtigungen
                  </div>
                  <div className="my-2 h-px bg-border" />
                  {notifications.length === 0 ? (
                    <div className="px-2 py-3 text-sm text-muted-foreground">
                      Keine neuen Benachrichtigungen.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {notifications.map((item) => (
                        <PopoverClose key={item.id} asChild>
                          <Link
                            href="/vacations"
                            className="block rounded-md border px-3 py-2 text-sm hover:bg-accent"
                            onClick={() => {
                              if (unreadCount > 0) {
                                markNotificationsMutation.mutate();
                              }
                            }}
                          >
                            {item.message}
                          </Link>
                        </PopoverClose>
                      ))}
                    </div>
                  )}
                  <div className="mt-3">
                    <PopoverClose asChild>
                      <Link
                        href="/vacations"
                        className="block w-full rounded-md border px-3 py-2 text-center text-sm font-medium hover:bg-accent"
                        onClick={() => {
                          if (unreadCount > 0) {
                            markNotificationsMutation.mutate();
                          }
                        }}
                      >
                        Urlaub öffnen
                      </Link>
                    </PopoverClose>
                  </div>
                </PopoverContent>
              </Popover>
              <Popover>
                <PopoverTrigger asChild>
                  <button
                    aria-label="Kontomenü"
                    className="inline-flex cursor-pointer"
                  >
                    <Avatar>
                      <AvatarFallback className="bg-primary text-primary-foreground font-semibold">
                        {user.email?.charAt(0)?.toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  </button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-56 p-2">
                  <div className="px-2 py-1 text-sm text-muted-foreground truncate">
                    {user.email}
                  </div>
                  <div className="my-2 h-px bg-border" />
                  <PopoverClose asChild>
                    <Button
                      variant="ghost"
                      className="w-full justify-start"
                      onClick={() => setProfileOpen(true)}
                    >
                      Profil
                    </Button>
                  </PopoverClose>
                  <Button
                    variant="ghost"
                    className="w-full justify-start"
                    onClick={() => logout()}
                  >
                    Abmelden
                  </Button>
                </PopoverContent>
              </Popover>
            </div>
          )}
          <ProfileModal open={profileOpen} onOpenChange={setProfileOpen} />
        </div>
      </div>

      {!user && (
        <div className="clinic-auth flex items-center justify-end gap-2 border-t py-2">
          <div className="flex items-center gap-3">
            {pathname === "/login" ? (
              <Link
                href="/register"
                className="text-sm border-2 border-primary bg-primary/5 px-3 py-2 rounded-md"
              >
                Registrieren
              </Link>
            ) : (
              <Link
                href="/login"
                className="text-sm border-2 border-primary bg-primary/5 px-3 py-2 rounded-md"
              >
                Anmelden
              </Link>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
