import Link from "next/link";
import { Camera, Mail, MapPin } from "lucide-react";
import { categories } from "@/lib/data";

export function Footer() {
  return (
    <footer className="relative border-t border-cream-300 bg-cream-50">
      <div className="pattern-grid absolute inset-0 opacity-30" />

      <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="lg:col-span-2">
            <h3 className="font-serif text-2xl font-semibold text-ink-900">
              Simply Victoria
            </h3>
            <p className="mt-2 text-xs tracking-[0.2em] text-gold-600 uppercase">
              Exquisite Headpieces · Handcrafted in London
            </p>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-600">
              Each piece is made to order in our London atelier, using the
              finest sinamay, ethically sourced feathers, and hand-dyed silks.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="mb-4 text-xs font-medium tracking-widest text-ink-500 uppercase">
              Explore
            </h4>
            <ul className="space-y-2.5 text-sm">
              {[
                { href: "/shop", label: "All Collections" },
                ...categories.map((category) => ({
                  href: `/shop?category=${encodeURIComponent(category.name)}`,
                  label: category.name,
                })),
                { href: "/account", label: "My Account" },
              ].map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-ink-600 transition-colors hover:text-gold-600"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="mb-4 text-xs font-medium tracking-widest text-ink-500 uppercase">
              Contact
            </h4>
            <ul className="space-y-3 text-sm text-ink-600">
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-gold-600" />
                <span>hello@simplyvictoria.com</span>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-gold-600" />
                <span>London, United Kingdom</span>
              </li>
              <li className="flex items-center gap-2">
                <Camera className="h-4 w-4 text-gold-600" />
                <span>@simplyvictoria</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-cream-300 pt-8 sm:flex-row">
          <p className="text-xs text-ink-500">
            © {new Date().getFullYear()} Simply Victoria. All rights reserved.
          </p>
          <div className="flex gap-6 text-xs text-ink-500">
            <Link href="/privacy" className="transition-colors hover:text-gold-600">
              Privacy
            </Link>
            <Link href="/terms" className="transition-colors hover:text-gold-600">
              Terms
            </Link>
            <Link href="/shipping" className="transition-colors hover:text-gold-600">
              Shipping
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}