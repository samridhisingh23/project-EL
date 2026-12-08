"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { OUTCOMES, STATUS_LABEL, type CaseStatus } from "@/lib/status";

const NEXT_STEP: Partial<Record<CaseStatus, CaseStatus>> = {
  accepted: "on_the_way",
  on_the_way: "reached",
  reached: "in_treatment",
};

export default function CaseActions({
  caseId,
  mode,
  status,
}: {
  caseId: string;
  mode: "alert" | "active";
  status?: CaseStatus;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<CaseStatus>("returned_to_area");
  const [note, setNote] = useState("");

  async function run(fn: () => PromiseLike<{ error: { message: string } | null }>) {
    setBusy(true);
    setError(null);
    const { error } = await fn();
    setBusy(false);
    if (error) setError(error.message);
    router.refresh();
  }

  const supabase = createClient();
  const respond = (action: "accept" | "decline") =>
    run(() => supabase.rpc("respond_to_case", { p_case: caseId, p_action: action }));
  const update = (s: CaseStatus, n?: string) =>
    run(() => supabase.rpc("update_case_status", { p_case: caseId, p_status: s, p_note: n?.trim() || null }));

  const btn = "rounded-full px-5 py-2.5 text-sm font-semibold transition disabled:opacity-50";

  return (
    <div className="mt-4">
      {mode === "alert" ? (
        <div className="flex gap-3">
          <button disabled={busy} onClick={() => respond("accept")} className={`${btn} flex-1 bg-teal text-white hover:bg-teal-deep`}>
            Accept
          </button>
          <button disabled={busy} onClick={() => respond("decline")} className={`${btn} border border-line bg-paper hover:bg-teal-soft`}>
            Decline
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {status && NEXT_STEP[status] && (
            <button disabled={busy} onClick={() => update(NEXT_STEP[status]!)} className={`${btn} w-full bg-teal text-white hover:bg-teal-deep`}>
              Mark: {STATUS_LABEL[NEXT_STEP[status]!]}
            </button>
          )}
          <details className="rounded-xl border border-line bg-cream p-3">
            <summary className="cursor-pointer text-sm font-semibold">Close this case</summary>
            <div className="mt-3 space-y-2">
              <select
                value={outcome}
                onChange={(e) => setOutcome(e.target.value as CaseStatus)}
                className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm"
                aria-label="Outcome"
              >
                {OUTCOMES.map((o) => (
                  <option key={o} value={o}>{STATUS_LABEL[o]}</option>
                ))}
              </select>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={300}
                placeholder="Note for the reporter (optional)"
                className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm"
              />
              <button disabled={busy} onClick={() => update(outcome, note)} className={`${btn} w-full bg-marigold text-ink hover:brightness-95`}>
                Close with this outcome
              </button>
            </div>
          </details>
        </div>
      )}
      {error && <p role="alert" className="mt-2 rounded-lg bg-coral/10 px-3 py-2 text-sm text-coral-deep">{error}</p>}
    </div>
  );
}
