import Link from "next/link";
import { BRAND_BANGLA, BRAND_LATIN, BRAND_NAME } from "@/lib/brand";

export function BrandLink({ onClick }: { onClick?: () => void }) {
  return (
    <Link
      href="/"
      className="wordmark"
      aria-label={`${BRAND_NAME} home`}
      onClick={onClick}
    >
      <span className="wordmark-bangla" lang="bn">{BRAND_BANGLA}</span>
      <span className="wordmark-shop" lang="en">{BRAND_LATIN}</span>
      <span className="wordmark-dot" aria-hidden="true">.</span>
    </Link>
  );
}
