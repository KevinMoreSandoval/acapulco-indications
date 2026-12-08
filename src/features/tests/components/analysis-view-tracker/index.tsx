"use client";

import { useEffect, useRef } from "react";
import { getVisitorId } from "../../utils/visitor";

export default function AnalysisViewTracker({ analysisId }: { analysisId: number }) {
  const recordedId = useRef<number | null>(null);

  useEffect(() => {
    function recordWhenVisible() {
      if (document.visibilityState !== "visible" || recordedId.current === analysisId) return;
      recordedId.current = analysisId;
      void (async () => {
        try {
          await fetch(`/api/tests/${analysisId}/views`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ visitorId: getVisitorId() }),
            keepalive: true,
          });
        } catch {
          // Statistics must never interrupt reading or trigger automatic write retries.
        }
      })();
    }
    recordWhenVisible();
    document.addEventListener("visibilitychange", recordWhenVisible);
    return () => document.removeEventListener("visibilitychange", recordWhenVisible);
  }, [analysisId]);

  return null;
}
