"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { CreditCard, History, LineChart, LogOut, MessageSquarePlus, Settings, ShieldCheck, User } from "lucide-react";
import { signOut } from "@/lib/actions/auth.actions";

type Props = { name: string | null; email: string | null; imageUrl: string | null; isAdmin?: boolean };

function initials(name: string | null, email: string | null) {
  const source = name || email || "?";
  const parts = source.replace(/@.*/, "").split(/[\s._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "?") + (parts[1]?.[0] ?? "")).toUpperCase();
}

export default function UserMenu({ name, email, imageUrl, isAdmin = false }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  // Close after navigating.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) { setLastPath(pathname); setOpen(false); }

  const items = [
    { href: "/settings/account", label: "Account", icon: User },
    { href: "/settings", label: "Settings", icon: Settings },
    { href: "/settings/billing", label: "Billing", icon: CreditCard },
    { href: "/history", label: "Lesson history", icon: History },
    { href: "/progress", label: "Progress", icon: LineChart },
    { href: "/feedback", label: "Send feedback", icon: MessageSquarePlus },
  ];
  if (isAdmin) items.unshift({ href: "/admin/waitlist", label: "Admin dashboard", icon: ShieldCheck });

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Open account menu"
        className="flex size-10 items-center justify-center overflow-hidden rounded-full border-2 border-cyan-300/60 bg-linear-to-br from-[#6b5bff] to-[#00e3fd] text-sm font-bold text-[#040a28]"
      >
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt="" className="size-full object-cover" referrerPolicy="no-referrer" />
        ) : (
          initials(name, email)
        )}
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-40 mt-2 w-64 rounded-2xl border border-white/10 bg-[#0f1838] p-2 shadow-xl">
          <div className="border-b border-white/10 px-3 pb-3 pt-1">
            <p className="truncate text-sm font-semibold text-white">{name || "Your account"}</p>
            {email && <p className="truncate text-xs text-slate-400">{email}</p>}
            {isAdmin && (
              <span className="mt-2 inline-block rounded-md border border-cyan-300/30 bg-cyan-300/10 px-2 py-0.5 text-[11px] font-semibold text-cyan-200">
                Admin · full access
              </span>
            )}
          </div>
          <div className="py-1">
            {items.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} role="menuitem" className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-200 hover:bg-white/5">
                <Icon className="size-4 text-slate-400" aria-hidden="true" /> {label}
              </Link>
            ))}
          </div>
          <form action={signOut} className="border-t border-white/10 pt-1">
            <button type="submit" role="menuitem" className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-slate-200 hover:bg-white/5">
              <LogOut className="size-4 text-slate-400" aria-hidden="true" /> Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
