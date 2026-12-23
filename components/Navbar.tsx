import React from 'react'
import Link from 'next/link'
import { Suspense } from 'react'
import NavItems from './NavItems'
import { Show, SignInButton, SignUpButton, UserButton } from '@clerk/nextjs'

const Navbar = () => {
  return (
    <nav className="navbar">
      <Link href="/">
        <div className="flex items-center gap-2.5 cursor-pointer">
          <svg
            role="img"
            aria-label="Mentoro logo"
            width="44"
            height="44"
            viewBox="0 0 44 44"
            xmlns="http://www.w3.org/2000/svg"
          >
            <image href="/images/logo.svg" width="44" height="44" />
          </svg>
        </div>
      </Link>
      <div className="flex items-center gap-8">
        <Suspense fallback={<nav className="flex items-center gap-4" aria-label="Main navigation" />}>
          <NavItems />
        </Suspense>
        <Suspense fallback={<div className="h-10 w-20" aria-hidden="true" />}>
          <Show when="signed-out">
            <div className="flex items-center gap-2">
              <SignInButton mode="redirect">
                <button className="btn-signin" type="button">Sign In</button>
              </SignInButton>
              <SignUpButton mode="redirect">
                <button className="btn-primary" type="button">Sign Up</button>
              </SignUpButton>
            </div>
          </Show>
          <Show when="signed-in">
            <UserButton />
          </Show>
        </Suspense>
      </div>
    </nav>
  )
}

export default Navbar
