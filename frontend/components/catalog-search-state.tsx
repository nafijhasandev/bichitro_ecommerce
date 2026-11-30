"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";

export type CatalogSearch =
  | { kind: "browse"; category?: string }
  | { kind: "text"; query: string }
  | { kind: "photo"; matches: number[] };

const CatalogSearchContext = createContext<{
  search: CatalogSearch;
  setSearch: (search: CatalogSearch) => void;
} | null>(null);

export function CatalogSearchProvider({ children }: { children: ReactNode }) {
  const [search, setSearch] = useState<CatalogSearch>({ kind: "browse" });
  return (
    <CatalogSearchContext.Provider value={{ search, setSearch }}>
      {children}
    </CatalogSearchContext.Provider>
  );
}

export function useCatalogSearch() {
  const context = useContext(CatalogSearchContext);
  if (!context) throw new Error("Catalog search requires its provider");
  return context;
}

export function useOpenCatalog() {
  const { setSearch } = useCatalogSearch();
  const router = useRouter();
  const pathname = usePathname();

  return function openCatalog(search: CatalogSearch) {
    setSearch(search);
    if (pathname !== "/") {
      router.push("/#shop");
      return;
    }
    requestAnimationFrame(() => {
      document.getElementById("collection-title")?.focus({ preventScroll: true });
      document.getElementById("shop")?.scrollIntoView({ block: "start" });
    });
  };
}
