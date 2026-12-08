import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ANIMALS, STATUS_LABEL, isClosed, type CaseStatus } from "@/lib/status";
import CaseActions from "./CaseActions";

export const metadata = { title: "Responder inbox — Project EL" };

type Row = {
  status: string;
  alerted_at: string;
  cases: {
    id: string;
    animal_type: string;
    status: CaseStatus;
    description: string | null;
    landmark: string | null;
    lat: number;
    lng: number;
    photo_path: string | null;
    assigned_org_id: string | null;
    created_at: string;
  } | null;
};

const ago = (iso: string, now: number) => {
  const m = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));
  return m < 1 ? "just now" : m < 60 ? `${m} min ago` : `${Math.floor(m / 60)} h ago`;
};

async function ResponderContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/responder");
  const { data: myOrgs } = await supabase
    .from("organizations")
    .select("id, name")
    .eq("owner_id", user.id)
    .eq("status", "approved");
  const mine = myOrgs ?? [];
  if (mine.length === 0) redirect("/join");
  const myIds = mine.map((o) => o.id);

  const { data } = await supabase
    .from("case_alerts")
    .select("status, alerted_at, cases(id, animal_type, status, description, landmark, lat, lng, photo_path, assigned_org_id, created_at)")
    .in("org_id", myIds)
    .order("alerted_at", { ascending: false });
  const rows = (data ?? []) as unknown as Row[];

  // eslint-disable-next-line react-hooks/purity -- server component, evaluated per request
  const now = Date.now();
  const photo = (p: string | null) => (p ? supabase.storage.from("case-photos").getPublicUrl(p).data.publicUrl : null);

  const incoming = rows.filter((r) => r.cases && r.status === "pending" && r.cases.status === "reported" && !r.cases.assigned_org_id);
  const active = rows.filter((r) => r.cases && r.cases.assigned_org_id && myIds.includes(r.cases.assigned_org_id) && !isClosed(r.cases.status));
  const closed = rows.filter((r) => r.cases && r.cases.assigned_org_id && myIds.includes(r.cases.assigned_org_id) && isClosed(r.cases.status));

  const Card = ({ r, mode }: { r: Row; mode?: "alert" | "active" }) => {
    const c = r.cases!;
    const a = ANIMALS.find((x) => x.value === c.animal_type);
    const url = photo(c.photo_path);
    return (
      <li className="overflow-hidden rounded-2xl border border-line bg-paper">
        {url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt={`Reported ${a?.label ?? "animal"}`} className="h-44 w-full object-cover" />
        )}
        <div className="p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-lg font-semibold">{a?.emoji} {a?.label ?? "Animal"}</p>
            <span className="rounded-full bg-marigold-soft px-3 py-1 text-xs font-semibold">{STATUS_LABEL[c.status]}</span>
          </div>
          <p className="text-sm text-muted">{ago(c.created_at, now)}{c.landmark ? ` · near ${c.landmark}` : ""}</p>
          {c.description && <p className="mt-2 text-sm">“{c.description}”</p>}
          <div className="mt-3 flex flex-wrap gap-4 text-sm font-medium text-teal-deep">
            <a className="underline" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps?q=${c.lat},${c.lng}`}>Open in Maps</a>
            <Link className="underline" href={`/cases/${c.id}`}>Case timeline</Link>
          </div>
          {mode && <CaseActions caseId={c.id} mode={mode} status={c.status} />}
        </div>
      </li>
    );
  };

  return (
    <>
      <p className="text-muted">{mine.map((o) => o.name).join(", ")}</p>

      <h2 className="mt-8 text-xl font-semibold text-teal-deep">New alerts ({incoming.length})</h2>
      {incoming.length === 0 ? (
        <p className="mt-2 rounded-2xl border border-line bg-paper p-5 text-sm text-muted">No open alerts right now. This page updates when you refresh.</p>
      ) : (
        <ul className="mt-3 space-y-4">{incoming.map((r) => <Card key={r.cases!.id} r={r} mode="alert" />)}</ul>
      )}

      <h2 className="mt-10 text-xl font-semibold text-teal-deep">Your active cases ({active.length})</h2>
      {active.length === 0 ? (
        <p className="mt-2 rounded-2xl border border-line bg-paper p-5 text-sm text-muted">Cases you accept will appear here.</p>
      ) : (
        <ul className="mt-3 space-y-4">{active.map((r) => <Card key={r.cases!.id} r={r} mode="active" />)}</ul>
      )}

      {closed.length > 0 && (
        <>
          <h2 className="mt-10 text-xl font-semibold text-teal-deep">Closed ({closed.length})</h2>
          <ul className="mt-3 space-y-4">{closed.map((r) => <Card key={r.cases!.id} r={r} />)}</ul>
        </>
      )}
    </>
  );
}

export default function ResponderPage() {
  return (
    <div className="mx-auto max-w-xl px-5 py-8">
      <h1 className="text-3xl font-semibold text-teal-deep">Responder inbox</h1>
      <Suspense fallback={<div className="mt-6 h-40 animate-pulse rounded-2xl bg-line" />}>
        <ResponderContent />
      </Suspense>
    </div>
  );
}
