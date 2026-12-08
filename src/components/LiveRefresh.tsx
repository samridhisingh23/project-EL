"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

// Re-fetches the page whenever this case changes, so the timeline updates live.
export default function LiveRefresh({ caseId }: { caseId: string }) {
  const router = useRouter();
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`case-${caseId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "case_events", filter: `case_id=eq.${caseId}` }, () => router.refresh())
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "cases", filter: `id=eq.${caseId}` }, () => router.refresh())
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [caseId, router]);
  return null;
}
