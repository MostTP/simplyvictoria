"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart } from "@/lib/cart-context";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { ShoppingBag, Menu, Search, User } from "lucide-react";
import { useState, useEffect } from "react";

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Collection" },
  { href: "/account", label: "Account" },
];

export function Navbar() {
  const { totalItems } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [logoUrl, setLogoUrl] = useState("/Simplyvictoria_Black_Logo.png");
  const pathname = usePathname();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/storefront-images", { cache: "no-store" })
      .then((response) => response.json())
      .then((images) => {
        if (active && typeof images.logoUrl === "string") setLogoUrl(images.logoUrl);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [pathname]);

  const closeTransientMenus = () => {
    setMobileOpen(false);
    setSearchOpen(false);
  };

  return (
    <>
      <nav
        className={`sticky top-0 z-50 transition-all duration-300 ${
          scrolled
            ? "border-b border-cream-300 bg-cream-50/90 shadow-sm backdrop-blur-xl"
            : "border-b border-transparent bg-cream-100/60 backdrop-blur-sm"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:h-20 sm:px-6 lg:px-8">
          {/* Logo */}
          <Link href="/" onClick={closeTransientMenus} className="group flex shrink-0 items-center gap-2">
            <img
              src={logoUrl}
              alt="Simplyvictoria"
              className="h-10 w-auto object-contain transition-transform duration-300 group-hover:scale-105 sm:h-12"
            />
          </Link>

          {/* Desktop Nav */}
          <div className="hidden items-center gap-0 xl:flex">
            {navLinks.map((link) => {
              const isActive =
                pathname === link.href ||
                (link.href !== "/" && pathname.startsWith(link.href.split("?")[0]));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={closeTransientMenus}
                  className={`relative px-2 py-2 text-[10px] font-medium tracking-[0.1em] uppercase transition-colors duration-200 ${
                    isActive
                      ? "text-gold-600"
                      : "text-ink-600 hover:text-gold-600"
                  }`}
                >
                  {link.label}
                  <span
                    className={`absolute bottom-0 left-1/2 h-px -translate-x-1/2 bg-gold-500 transition-all duration-300 ${
                      isActive ? "w-6" : "w-0"
                    }`}
                  />
                </Link>
              );
            })}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1 sm:gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSearchOpen(!searchOpen)}
              className="text-ink-600 hover:bg-cream-200 hover:text-gold-600"
              aria-label="Search"
            >
              <Search className="h-5 w-5" />
            </Button>

            <Link href="/account" onClick={closeTransientMenus}>
              <Button
                variant="ghost"
                size="icon"
                className="text-ink-600 hover:bg-cream-200 hover:text-gold-600"
                aria-label="Account"
              >
                <User className="h-5 w-5" />
              </Button>
            </Link>

            <Link href="/cart" onClick={closeTransientMenus}>
              <Button
                variant="ghost"
                size="icon"
                className="relative text-ink-600 hover:bg-cream-200 hover:text-gold-600"
                aria-label={`Cart with ${totalItems} items`}
              >
                <ShoppingBag className="h-5 w-5" />
                {totalItems > 0 && (
                  <Badge className="absolute -right-0.5 -top-0.5 h-5 min-w-5 justify-center rounded-full border-2 border-cream-100 bg-gold-500 p-0 text-[10px] font-bold text-white">
                    {totalItems > 99 ? "99+" : totalItems}
                  </Badge>
                )}
              </Button>
            </Link>

            {/* Mobile menu */}
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger
                className="xl:hidden"
                aria-label="Open menu"
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-ink-600 hover:bg-cream-200 hover:text-gold-600"
                  />
                }
              >
                  <Menu className="h-5 w-5" />
              </SheetTrigger>
              <SheetContent
                side="right"
                className="w-full max-w-sm border-l border-cream-300 bg-cream-50 p-0"
              >
                <SheetHeader className="border-b border-cream-300 p-6">
                  <SheetTitle className="font-serif text-2xl text-ink-900">
                    Menu
                  </SheetTitle>
                </SheetHeader>
                <div className="flex flex-col p-6">
                  {navLinks.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={closeTransientMenus}
                      className="border-b border-cream-200 py-4 font-serif text-xl text-ink-700 transition-colors last:border-0 hover:text-gold-600"
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>

        {/* Search bar */}
        <div
          className={`overflow-hidden border-t border-cream-300 bg-cream-50/95 backdrop-blur-xl transition-all duration-300 ${
            searchOpen ? "max-h-24 opacity-100" : "max-h-0 opacity-0"
          }`}
        >
          <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <input
                type="search"
                placeholder="Search for fascinators, hatinators, bridal pieces..."
                className="w-full rounded-lg border border-cream-300 bg-white py-3 pl-11 pr-4 text-sm text-ink-900 placeholder:text-ink-400 focus:border-gold-500/60 focus:outline-none focus:ring-2 focus:ring-gold-500/20"
              />
            </div>
          </div>
        </div>
      </nav>

      {/* Breadcrumbs */}
      {pathname !== "/" && <Breadcrumbs />}
    </>
  );
}

function Breadcrumbs() {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);

  if (segments.length === 0) return null;

  return (
    <div className="border-b border-cream-200 bg-cream-50/60">
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs text-ink-500"
        >
          <Link href="/" className="transition-colors hover:text-gold-600">
            Home
          </Link>
          {segments.map((segment, i) => {
            const href = "/" + segments.slice(0, i + 1).join("/");
            const isLast = i === segments.length - 1;
            const label = segment
              .replace(/-/g, " ")
              .replace(/\[|\]/g, "")
              .replace(/\b\w/g, (c) => c.toUpperCase());

            return (
              <span key={href} className="flex items-center gap-2">
                <span className="text-cream-500">/</span>
                {isLast ? (
                  <span className="font-medium text-ink-700">{label}</span>
                ) : (
                  <Link
                    href={href}
                    className="transition-colors hover:text-gold-600"
                  >
                    {label}
                  </Link>
                )}
              </span>
            );
          })}
        </nav>
      </div>
    </div>
  );
}