import Link from "next/link";
import { Suspense } from "react";
import { History, LineChart, LogOut, Settings } from "lucide-react";
import { Show, SignInButton, SignOutButton, SignUpButton, UserButton } from "@clerk/nextjs";
import Brand from "./Brand";
import NavItems from "./NavItems";

const Navbar = () => {
  return (
    <nav className="navbar">
      <Brand />
      <div className="flex items-center gap-3 sm:gap-6">
        <Suspense fallback={<nav className="hidden items-center gap-4 md:flex" aria-label="Main navigation" />}>
          <NavItems />
        </Suspense>
        <Suspense fallback={<div className="h-10 w-20" aria-hidden="true" />}>
          <Show when="signed-out">
            <div className="flex items-center gap-2">
              <Link href="/waitlist" className="btn-ghost hidden sm:inline-flex">
                Waitlist
              </Link>
              <SignInButton mode="redirect">
                <button className="btn-signin" type="button">
                  Sign in
                </button>
              </SignInButton>
              <SignUpButton mode="redirect">
                <button className="btn-primary hidden sm:inline-flex" type="button">
                  Sign up
                </button>
              </SignUpButton>
            </div>
          </Show>
          <Show when="signed-in">
            <div className="flex items-center gap-2">
              <Link
                href="/settings"
                className="hidden size-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200 transition hover:bg-white/10 sm:flex"
                aria-label="Settings"
              >
                <Settings className="size-4" />
              </Link>
              <UserButton>
                <UserButton.MenuItems>
                  <UserButton.Link label="Settings" labelIcon={<Settings className="size-4" />} href="/settings" />
                  <UserButton.Link label="Lesson history" labelIcon={<History className="size-4" />} href="/history" />
                  <UserButton.Link label="Progress" labelIcon={<LineChart className="size-4" />} href="/progress" />
                </UserButton.MenuItems>
              </UserButton>
              <SignOutButton>
                <button
                  type="button"
                  className="flex size-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200 transition hover:bg-white/10"
                  aria-label="Sign out"
                >
                  <LogOut className="size-4" />
                </button>
              </SignOutButton>
            </div>
          </Show>
        </Suspense>
      </div>
    </nav>
  );
};

export default Navbar;
