"use client";

import type { ReactNode } from "react";
import { useSelectedLayoutSegment } from "next/navigation";

export default function CatalogOnly({ children }: { children: ReactNode }) {
  const segment = useSelectedLayoutSegment();

  return segment === null ? children : null;
}
