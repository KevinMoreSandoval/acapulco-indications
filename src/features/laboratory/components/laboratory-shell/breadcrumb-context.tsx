"use client";

import { createContext, useContext, useEffect, type Dispatch, type SetStateAction } from "react";
import { usePathname } from "next/navigation";

export type AnalysisBreadcrumb = { pathname: string; analysisName: string; sectionLabel: string };

export const LaboratoryBreadcrumbContext = createContext<Dispatch<SetStateAction<AnalysisBreadcrumb | null>> | null>(null);

export function useAnalysisBreadcrumb(analysisName: string, sectionLabel: string) {
  const setBreadcrumb = useContext(LaboratoryBreadcrumbContext);
  const pathname = usePathname();

  useEffect(() => {
    if (!setBreadcrumb) return;
    setBreadcrumb({ pathname, analysisName, sectionLabel });
    return () => setBreadcrumb(null);
  }, [setBreadcrumb, pathname, analysisName, sectionLabel]);
}
