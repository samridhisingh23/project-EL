import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { ANIMALS, STATUS_LABEL, isClosed, type CaseStatus } from "@/lib/status";

export const metadata = { title: "My cases — Project EL" };

async function CasesContent() {
  const supabase = await createClient();
  const { data: cases } = await supabase
    .from("cases")
    .select("id, animal_type, status, landmark, created_at")
    .order("created_at", { ascending: false });

  return (
    <div className="mx-auto max-w-xl px-5 py-8">
      <div className="flex items-end justify-between">
        <h1 className="text-3xl font-semibold text-teal-deep">My cases</h1>
        <Link href="/report" className="rounded-full bg-coral px-5 py-2 text-sm font-semibold text-white hover:bg-coral-deep">
          New report
        </Link>
      </div>

      {!cases?.length ? (
        <div className="mt-8 rounded-2xl border border-line bg-paper p-8 text-center text-muted">
          You haven&apos;t reported any animals yet.
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {cases.map((c) => {
            const a = ANIMALS.find((x) => x.value === c.animal_type);
            const status = c.status as CaseStatus;
            return (
              <li key={c.id}>
                <Link
                  href={`/cases/${c.id}`}
                  className="flex items-center gap-4 rounded-2xl border border-line bg-paper p-4 transition hover:border-teal"
                >
                  <span className="text-3xl" aria-hidden>{a?.emoji ?? "🐾"}</span>
                  <span className="flex-1">
                    <span className="block font-semibold">{a?.label ?? "Animal"}</span>
                    <span className="block text-sm text-muted">
                      {c.landmark || "No landmark"} · {new Date(c.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                    </span>
                  </span>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      isClosed(status) ? "bg-teal-soft text-teal-deep" : "bg-marigold-soft text-ink"
                    }`}
                  >
                    {STATUS_LABEL[status]}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function CasesPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-xl px-5 py-8">
          <h1 className="text-3xl font-semibold text-teal-deep">My cases</h1>
          <div className="mt-6 h-20 animate-pulse rounded-2xl bg-line" />
        </div>
      }
    >
      <CasesContent />
    </Suspense>
  );
}
