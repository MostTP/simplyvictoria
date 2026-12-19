import "./globals.css";
import { Inter, Cormorant_Garamond } from "next/font/google";
import { Providers } from "./provider";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { CartProvider } from "@/lib/cart-context";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-cormorant",
  display: "swap",
});

export const metadata = {
  title: "Victoria | Exquisite Fascinators & Headpieces",
  description:
    "Handcrafted fascinators, hatinators, and bridal headpieces. Made to order in London.",
  icons: {
    icon: "/favicon.ico",
  },
  keywords: [
    "fascinators",
    "hatinators",
    "bridal headpieces",
    "millinery",
    "wedding accessories",
  ],
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#faf7f2",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${cormorant.variable}`}>
      <body className="min-h-screen bg-cream-100 font-sans text-ink-900 antialiased">
        <Providers>
          <CartProvider>
            <div className="relative z-10 flex min-h-screen flex-col">
              <Navbar />
              <main className="flex-1">{children}</main>
              <Footer />
            </div>
          </CartProvider>
        </Providers>
      </body>
    </html>
  );
}