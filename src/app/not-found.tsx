import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <section className="relative flex min-h-[60vh] items-center justify-center overflow-hidden px-4 py-20 sm:px-6 lg:py-28">
      <div aria-hidden="true" className="pattern-dots absolute inset-0 opacity-40" />

      <div className="relative mx-auto max-w-2xl text-center">
        <p className="text-xs font-medium tracking-[0.3em] text-gold-700 uppercase">
          404 | Page not found
        </p>
        <h1 className="mt-4 text-balance font-serif text-4xl font-semibold text-ink-900 sm:text-6xl">
          This page is unavailable
        </h1>
        <p className="mx-auto mt-5 max-w-lg text-pretty leading-relaxed text-ink-600">
          The page may have moved, or the link may be incorrect. Find your way
          back to something beautiful.
        </p>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/">
            <Button className="h-12 w-full bg-gold-500 px-6 text-white hover:bg-gold-600 sm:w-auto">
              <ArrowLeft aria-hidden="true" className="mr-2 size-4" />
              Back to Home
            </Button>
          </Link>
          <Link href="/shop">
            <Button
              variant="outline"
              className="h-12 w-full px-6 sm:w-auto"
            >
              Explore Collection
              <ArrowRight aria-hidden="true" className="ml-2 size-4" />
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
