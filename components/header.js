"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Search, User, Heart, ShoppingBag, Menu, X } from "lucide-react";
import { useStore } from "./store";
import { SITE, categories } from "@/lib/data";

export default function Header() {
  const { cart, wish, user, logout } = useStore();
  const [open, setOpen] = useState(false);
  const [acctOpen, setAcctOpen] = useState(false);
  const acctRef = useRef(null);
  const path = usePathname();
  const router = useRouter();

  useEffect(() => {
    setOpen(false);
    setAcctOpen(false);
  }, [path]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (acctRef.current && !acctRef.current.contains(e.target)) {
        setAcctOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const n = Object.values(cart).reduce((a, b) => a + b, 0);
  const links = [["/shop", "Shop all"], ...categories.map((c) => [`/category/${c.slug}`, c.name])];

  const handleLogout = async () => {
    await logout();
    setAcctOpen(false);
    router.push("/");
  };

  return (
    <header className="border-b border-sand bg-paper">
      <div className="wrap flex flex-wrap items-center gap-4 py-3">
        <button
          className="lg:hidden"
          aria-label="Menu"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <Link href="/" className="mr-auto flex items-center py-0.5 pr-2" aria-label={SITE.name}>
          <img
            src="/brand/logo-mobile.svg"
            alt="HomeEase"
            width={150}
            height={42}
            className="h-9 w-auto sm:hidden"
          />
          <img
            src="/brand/logo-main.svg"
            alt="HomeEase — Everyday Essentials. Better Living."
            width={195}
            height={52}
            className="hidden h-12 w-auto sm:block"
          />
        </Link>
        <form action="/shop" className="order-last flex w-full md:order-none md:w-72">
          <input
            name="q"
            className="field !rounded-r-none"
            placeholder="Search products"
            aria-label="Search products"
          />
          <button className="btn !rounded-l-none" aria-label="Search">
            <Search size={16} />
          </button>
        </form>

        <div className="relative" ref={acctRef}>
          <button
            type="button"
            aria-label="Account menu"
            aria-expanded={acctOpen}
            onClick={() => setAcctOpen((v) => !v)}
            className="flex items-center gap-1.5 rounded-full px-2 py-1 hover:bg-sand/60"
          >
            <User />
            <span className="hidden text-xs font-semibold sm:inline">
              {user ? user.name.split(" ")[0] : "Account"}
            </span>
          </button>
          {acctOpen && (
            <div className="absolute right-0 z-50 mt-2 w-48 rounded-2xl border border-sand bg-paper p-2 text-sm shadow-lg">
              {user ? (
                <>
                  <div className="border-b border-sand px-3 py-2 text-xs opacity-75">
                    Signed in as <b>{user.name}</b>
                  </div>
                  <Link
                    href="/account"
                    className="block rounded-xl px-3 py-2 hover:bg-sand/60"
                  >
                    My Account
                  </Link>
                  <Link
                    href="/account?tab=orders"
                    className="block rounded-xl px-3 py-2 hover:bg-sand/60"
                  >
                    My Orders
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full rounded-xl px-3 py-2 text-left text-ink hover:bg-sand/60"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="block rounded-xl px-3 py-2 hover:bg-sand/60"
                  >
                    Login
                  </Link>
                  <Link
                    href="/signup"
                    className="block rounded-xl px-3 py-2 hover:bg-sand/60"
                  >
                    Sign Up
                  </Link>
                  <Link
                    href="/account"
                    className="block rounded-xl px-3 py-2 hover:bg-sand/60"
                  >
                    My Account
                  </Link>
                </>
              )}
            </div>
          )}
        </div>

        <Link href="/wishlist" aria-label="Wishlist" className="flex">
          <Heart />
          <sup>{wish.length || ""}</sup>
        </Link>
        <Link href="/cart" aria-label="Cart" className="flex">
          <ShoppingBag />
          <sup>{n || ""}</sup>
        </Link>
      </div>
      <nav
        className={`wrap flex-col gap-3 pb-3 text-sm lg:flex lg:flex-row lg:flex-wrap lg:gap-x-5 lg:gap-y-2 ${
          open ? "flex" : "hidden"
        }`}
      >
        {links.map(([h, t]) => (
          <Link key={h} href={h} className="hover:text-leaf">
            {t}
          </Link>
        ))}
      </nav>
    </header>
  );
}
