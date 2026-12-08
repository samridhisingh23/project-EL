"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function OrgDecision({ orgId }: { orgId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function decide(status: "approved" | "rejected") {
    setBusy(true);
    setError(null);
    const { error } = await createClient().rpc("admin_set_org_status", { p_org: orgId, p_status: status });
    setBusy(false);
    if (error) setError(error.message);
    router.refresh();
  }

  return (
    <div className="mt-3">
      <div className="flex gap-3">
        <button disabled={busy} onClick={() => decide("approved")} className="flex-1 rounded-full bg-teal px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-deep disabled:opacity-50">
          Approve
        </button>
        <button disabled={busy} onClick={() => decide("rejected")} className="rounded-full border border-line bg-paper px-5 py-2.5 text-sm font-semibold hover:bg-coral/10 disabled:opacity-50">
          Reject
        </button>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-coral-deep">{error}</p>}
    </div>
  );
}

export function WidenButton({ caseId }: { caseId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function widen() {
    setBusy(true);
    setMsg(null);
    const { data, error } = await createClient().rpc("admin_widen_alerts", { p_case: caseId, p_radius_km: 40 });
    setBusy(false);
    setMsg(error ? error.message : data > 0 ? `Alerted ${data} more team${data === 1 ? "" : "s"}.` : "No additional teams within 40 km.");
    router.refresh();
  }

  return (
    <div className="mt-3">
      <button disabled={busy} onClick={widen} className="rounded-full bg-coral px-5 py-2.5 text-sm font-semibold text-white hover:bg-coral-deep disabled:opacity-50">
        {busy ? "Alerting…" : "Alert more teams (40 km)"}
      </button>
      {msg && <p role="status" className="mt-2 text-sm text-muted">{msg}</p>}
    </div>
  );
}
