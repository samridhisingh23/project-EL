import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import CasesMapLazy from "@/components/CasesMapLazy";
import { ANIMALS, STATUS_LABEL, isClosed, type CaseStatus } from "@/lib/status";
import { OrgDecision, WidenButton } from "./AdminActions";

export const metadata = { title: "Admin — Project EL" };

const UNANSWERED_MINS = 10;

async function AdminContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role !== "admin") notFound();

  const [{ data: orgs }, { data: cases }, { data: alerts }] = await Promise.all([
    supabase.from("organizations").select("id, name, phone, area_note, animal_types, status, created_at").order("created_at", { ascending: false }),
    supabase.from("cases").select("id, animal_type, status, landmark, lat, lng, created_at, assigned_org_id").order("created_at", { ascending: false }),
    supabase.from("case_alerts").select("case_id"),
  ]);

  const pending = (orgs ?? []).filter((o) => o.status === "pending");
  const approved = (orgs ?? []).filter((o) => o.status === "approved");
  const open = (cases ?? []).filter((c) => !isClosed(c.status as CaseStatus));
  const alertCount = new Map<string, number>();
  (alerts ?? []).forEach((a) => alertCount.set(a.case_id, (alertCount.get(a.case_id) ?? 0) + 1));

  // eslint-disable-next-line react-hooks/purity -- server component, evaluated per request
  const now = Date.now();
  const waiting = (iso: string) => Math.floor((now - new Date(iso).getTime()) / 60000);
  const isUnanswered = (c: { status: string; created_at: string }) => c.status === "reported" && waiting(c.created_at) >= UNANSWERED_MINS;
  const unanswered = open.filter(isUnanswered);

  const points = open.map((c) => ({
    id: c.id,
    lat: c.lat,
    lng: c.lng,
    label: `${ANIMALS.find((a) => a.value === c.animal_type)?.label ?? "Animal"} · ${STATUS_LABEL[c.status as CaseStatus]}`,
    href: `/cases/${c.id}`,
    urgent: isUnanswered(c),
  }));

  return (
    <>
      <div className="mt-6 grid grid-cols-3 gap-3 text-center">
        {[
          { n: pending.length, label: "Teams to review" },
          { n: approved.length, label: "Approved teams" },
          { n: unanswered.length, label: "Unanswered cases", hot: unanswered.length > 0 },
        ].map((s) => (
          <div key={s.label} className={`rounded-2xl border p-4 ${s.hot ? "border-coral bg-coral/10" : "border-line bg-paper"}`}>
            <p className="font-display text-3xl font-semibold text-teal-deep">{s.n}</p>
            <p className="text-xs text-muted">{s.label}</p>
          </div>
        ))}
      </div>

      <h2 className="mt-10 text-xl font-semibold text-teal-deep">Teams awaiting approval</h2>
      {pending.length === 0 ? (
        <p className="mt-2 rounded-2xl border border-line bg-paper p-5 text-sm text-muted">Nobody is waiting.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {pending.map((o) => (
            <li key={o.id} className="rounded-2xl border border-line bg-paper p-4">
              <p className="text-lg font-semibold">{o.name}</p>
              <p className="text-sm text-muted">
                {o.phone}{o.area_note ? ` · ${o.area_note}` : ""} · {o.animal_types.length ? o.animal_types.join(", ") : "any animal"}
              </p>
              <p className="mt-1 text-xs text-muted">Check the team is genuine (call or look them up) before approving.</p>
              <OrgDecision orgId={o.id} />
            </li>
          ))}
        </ul>
      )}

      <h2 className="mt-10 text-xl font-semibold text-teal-deep">Open cases ({open.length})</h2>
      <p className="mt-1 text-sm text-muted">
        <span className="font-semibold text-coral-deep">Red pins</span> have had no answer for {UNANSWERED_MINS}+ minutes.
      </p>
      <div className="mt-3">
        <CasesMapLazy points={points} />
      </div>

      {open.length > 0 && (
        <ul className="mt-4 space-y-3">
          {open.map((c) => {
            const a = ANIMALS.find((x) => x.value === c.animal_type);
            const hot = isUnanswered(c);
            return (
              <li key={c.id} className={`rounded-2xl border p-4 ${hot ? "border-coral bg-coral/5" : "border-line bg-paper"}`}>
                <div className="flex items-center justify-between gap-2">
                  <Link href={`/cases/${c.id}`} className="font-semibold text-teal-deep underline-offset-4 hover:underline">
                    {a?.emoji} {a?.label} {c.landmark ? `· ${c.landmark}` : ""}
                  </Link>
                  <span className="rounded-full bg-marigold-soft px-3 py-1 text-xs font-semibold">{STATUS_LABEL[c.status as CaseStatus]}</span>
                </div>
                <p className="text-sm text-muted">
                  {waiting(c.created_at)} min ago · {alertCount.get(c.id) ?? 0} team{(alertCount.get(c.id) ?? 0) === 1 ? "" : "s"} alerted
                </p>
                {hot && (
                  <>
                    {(alertCount.get(c.id) ?? 0) === 0 && <p className="mt-1 text-sm font-medium text-coral-deep">No team was in range. Widen the search or call a helpline.</p>}
                    <WidenButton caseId={c.id} />
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

export default function AdminPage() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-8">
      <h1 className="text-3xl font-semibold text-teal-deep">Coordinator dashboard</h1>
      <Suspense fallback={<div className="mt-6 h-40 animate-pulse rounded-2xl bg-line" />}>
        <AdminContent />
      </Suspense>
    </div>
  );
}
