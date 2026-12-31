"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { useAuth } from "@clerk/nextjs";
import { cn } from "@/lib/utils";

const navItems = [
  { label: "Home", href: "/" },
  { label: "Learning Companions", href: "/companions" },
  { label: "My Journey", href: "/my-journey" },
];

const NavItems = () => {
  const pathname = usePathname();
  const { isSignedIn } = useAuth();
  const items = isSignedIn ? navItems : navItems.filter((item) => item.href !== "/my-journey");

  return (
    <>
      <nav className="hidden items-center gap-6 text-sm text-slate-300 md:flex" aria-label="Main navigation">
        {items.map(({ label, href }) => (
          <Link
            href={href}
            key={label}
            className={cn(
              "relative py-1 transition hover:text-white",
              pathname === href && "font-semibold text-white after:absolute after:inset-x-0 after:-bottom-1 after:h-0.5 after:rounded-full after:bg-cyan-300",
            )}
          >
            {label}
          </Link>
        ))}
      </nav>
      <details className="relative md:hidden">
        <summary className="flex size-10 list-none items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white marker:content-none [&::-webkit-details-marker]:hidden">
          <Menu className="size-4" aria-hidden="true" />
          <span className="sr-only">Open menu</span>
        </summary>
        <div className="absolute right-0 z-20 mt-2 min-w-52 rounded-2xl border border-white/10 bg-[#0f1838] p-2 shadow-xl">
          {items.map(({ label, href }) => (
            <Link
              href={href}
              key={label}
              className={cn(
                "block rounded-xl px-3 py-2 text-sm text-slate-200 hover:bg-white/5",
                pathname === href && "bg-white/10 font-semibold text-white",
              )}
            >
              {label}
            </Link>
          ))}
        </div>
      </details>
    </>
  );
};

export default NavItems;
