"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard,
  PiggyBank,
  ArrowLeftRight,
  Banknote,
  SplitSquareHorizontal,
  Menu,
  LogOut,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/chunks", label: "Chunks", icon: PiggyBank },
  { href: "/transactions", label: "Transactions", icon: ArrowLeftRight },
  { href: "/income", label: "Income", icon: Banknote },
  { href: "/allocate", label: "Allocate", icon: SplitSquareHorizontal },
] as const;

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-1">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <Icon className="size-4" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

interface AppNavProps {
  email: string;
  logoutAction: () => Promise<void>;
}

export function AppNav({ email, logoutAction }: AppNavProps) {
  const [open, setOpen] = useState(false);

  const brand = (
    <div className="flex items-center gap-2 px-3 py-4">
      <Wallet className="size-5 text-primary" />
      <span className="text-lg font-semibold tracking-tight">Money Chunks</span>
    </div>
  );

  const footer = (
    <div className="mt-auto space-y-2 border-t px-3 py-4">
      <p className="truncate px-3 text-xs text-muted-foreground" title={email}>
        {email}
      </p>
      <form action={logoutAction}>
        <Button variant="ghost" size="sm" className="w-full justify-start gap-3" type="submit">
          <LogOut className="size-4" />
          Sign out
        </Button>
      </form>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r bg-card md:flex">
        {brand}
        <div className="px-3">
          <NavLinks />
        </div>
        {footer}
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-40 flex items-center gap-2 border-b bg-card px-4 py-3 md:hidden">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Open menu">
              <Menu className="size-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="flex w-64 flex-col p-0">
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            {brand}
            <div className="px-3">
              <NavLinks onNavigate={() => setOpen(false)} />
            </div>
            {footer}
          </SheetContent>
        </Sheet>
        <div className="flex items-center gap-2">
          <Wallet className="size-5 text-primary" />
          <span className="font-semibold">Money Chunks</span>
        </div>
      </header>
    </>
  );
}
