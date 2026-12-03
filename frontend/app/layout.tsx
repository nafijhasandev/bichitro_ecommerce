import type { Metadata } from "next";
import localFont from "next/font/local";
import { CartProvider } from "@/components/cart";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { CatalogSearchProvider } from "@/components/catalog-search-state";
import { SessionProvider } from "@/components/session";
import { BRAND_NAME } from "@/lib/brand";
import "./globals.css";
import "./theme.css";
import "./search.css";

const wordmarkFont = localFont({
  src: "./fonts/AnekBangla-Wordmark.woff2",
  weight: "800",
  variable: "--font-wordmark",
  display: "swap",
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: `${BRAND_NAME} | Thoughtful finds for everyday living`,
  description: "Shop considered homewares, accessories and stationery. Small joys, thoughtfully found in Bangladesh.",
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const themeScript = `(()=>{let saved;try{saved=localStorage.getItem('nook-theme')}catch{}document.documentElement.dataset.theme=saved==='dark'||saved==='light'?saved:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'})()`;
  return <html lang="en" className={wordmarkFont.variable} data-scroll-behavior="smooth" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head><body><SessionProvider><CartProvider><CatalogSearchProvider><Header />{children}<Footer /></CatalogSearchProvider></CartProvider></SessionProvider></body></html>;
}
