import Link from "next/link";
import { Suspense } from "react";
import Brand from "./Brand";
import NavItems from "./NavItems";
import UserMenu from "./UserMenu";
import { getUser } from "@/lib/auth";
import { getAdminEmail } from "@/lib/admin";

async function NavRight() {
  const user = await getUser();
  const isAdmin = user ? Boolean(await getAdminEmail()) : false;
  return (
    <>
      <NavItems signedIn={Boolean(user)} />
      {user ? (
        <UserMenu name={user.fullName} email={user.email} imageUrl={user.imageUrl} isAdmin={isAdmin} />
      ) : (
        <div className="flex items-center gap-2">
          <Link href="/waitlist" className="btn-ghost hidden sm:inline-flex">
            Waitlist
          </Link>
          <Link href="/sign-in" className="btn-signin">
            Sign in
          </Link>
          <Link href="/sign-up" className="btn-primary hidden sm:inline-flex">
            Sign up
          </Link>
        </div>
      )}
    </>
  );
}

const Navbar = () => {
  return (
    <nav className="navbar">
      <Brand />
      <div className="flex items-center gap-3 sm:gap-6">
        <Suspense fallback={<div className="h-10 w-40" aria-hidden="true" />}>
          <NavRight />
        </Suspense>
      </div>
    </nav>
  );
};

export default Navbar;
