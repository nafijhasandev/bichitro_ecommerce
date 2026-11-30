import Link from "next/link";
import { BrandLink } from "./brand-link";
import { BRAND_NAME } from "@/lib/brand";

export function Footer() {
  return <footer className="footer"><div className="container footer-grid"><div><BrandLink /><p>Small joys, thoughtfully found.<br />Made for the everyday.</p></div><div><h3>Explore</h3><Link href="/#shop">Shop all</Link><Link href="/#featured">Featured finds</Link><Link href="/#story">Our story</Link></div><div><h3>Good to know</h3><p>Delivery across Bangladesh</p>{process.env.NEXT_PUBLIC_DEMO_MODE !== "true" && <p>Secure checkout with SSLCOMMERZ</p>}<p>Prices in Bangladeshi Taka</p></div></div><div className="container footer-bottom"><span>© 2026 {BRAND_NAME}</span><span>Made for the moments in between.</span></div></footer>;
}
