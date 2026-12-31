"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const tabs = [
  { href: "/settings", label: "Learning" },
  { href: "/settings/account", label: "Account & security" },
  { href: "/settings/account/billing", label: "Billing" },
];

export default function SettingsTabs() {
  const pathname = usePathname();
  const active = (href: string) =>
    href === "/settings" ? pathname === "/settings"
      : href === "/settings/account" ? pathname.startsWith("/settings/account") && !pathname.startsWith("/settings/account/billing")
        : pathname.startsWith(href);
  return (
    <nav className="no-scrollbar flex gap-2 overflow-x-auto" aria-label="Settings sections">
      {tabs.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={active(t.href) ? "page" : undefined}
          className={cn(
            "whitespace-nowrap rounded-[0.8rem] px-4 py-2 text-sm transition",
            active(t.href) ? "bg-white/10 font-semibold text-white" : "text-slate-400 hover:bg-white/5 hover:text-white",
          )}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
