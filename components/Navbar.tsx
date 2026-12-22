import React from 'react'
import Link from 'next/link'
import NavItems from './NavItems'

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
        <NavItems />
        <p>Sign In</p>
      </div>
    </nav>
  )
}

export default Navbar
