"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { Menu, Settings } from "lucide-react";
import { useAuth } from "@clerk/nextjs";
import { cn } from "@/lib/utils";

const signedInItems = [
  { label: "Home", href: "/" },
  { label: "Companions", href: "/companions" },
  { label: "My Journey", href: "/my-journey" },
  { label: "History", href: "/history" },
  { label: "Progress", href: "/progress" },
];

const signedOutItems = [
  { label: "Home", href: "/" },
  { label: "Companions", href: "/companions" },
  { label: "Pricing", href: "/pricing" },
  { label: "Help", href: "/help" },
];

const isActive = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

const NavItems = () => {
  const pathname = usePathname();
  const { isSignedIn } = useAuth();
  const items = isSignedIn ? signedInItems : signedOutItems;
  const menuRef = useRef<HTMLDetailsElement>(null);

  // Close the mobile menu after navigating.
  useEffect(() => {
    if (menuRef.current) menuRef.current.open = false;
  }, [pathname]);

  return (
    <>
      <nav className="hidden items-center gap-5 text-sm text-slate-300 lg:flex" aria-label="Main navigation">
        {items.map(({ label, href }) => (
          <Link
            href={href}
            key={href}
            aria-current={isActive(pathname, href) ? "page" : undefined}
            className={cn(
              "relative py-1 transition hover:text-white",
              isActive(pathname, href) && "font-semibold text-white after:absolute after:inset-x-0 after:-bottom-1 after:h-0.5 after:rounded-full after:bg-cyan-300",
            )}
          >
            {label}
          </Link>
        ))}
      </nav>
      <details ref={menuRef} className="relative lg:hidden">
        <summary className="flex size-10 cursor-pointer list-none items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white marker:content-none [&::-webkit-details-marker]:hidden">
          <Menu className="size-4" aria-hidden="true" />
          <span className="sr-only">Open menu</span>
        </summary>
        <div className="absolute right-0 z-30 mt-2 min-w-56 rounded-2xl border border-white/10 bg-[#0f1838] p-2 shadow-xl">
          {items.map(({ label, href }) => (
            <Link
              href={href}
              key={href}
              aria-current={isActive(pathname, href) ? "page" : undefined}
              className={cn(
                "block rounded-xl px-3 py-2 text-sm text-slate-200 hover:bg-white/5",
                isActive(pathname, href) && "bg-white/10 font-semibold text-white",
              )}
            >
              {label}
            </Link>
          ))}
          {isSignedIn && (
            <>
              <div className="my-1 h-px bg-white/10" />
              <Link href="/pricing" className="block rounded-xl px-3 py-2 text-sm text-slate-200 hover:bg-white/5">Pricing</Link>
              <Link href="/settings" className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-slate-200 hover:bg-white/5">
                <Settings className="size-4" aria-hidden="true" /> Settings
              </Link>
            </>
          )}
        </div>
      </details>
    </>
  );
};

export default NavItems;
