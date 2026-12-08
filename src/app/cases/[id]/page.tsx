import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import LiveRefresh from "@/components/LiveRefresh";
import PinMapLazy from "./PinMapLazy";
import { ANIMALS, HELPLINES, STATUS_HINT, STATUS_LABEL, isClosed, type CaseStatus } from "@/lib/status";

// The journey every case follows, before it reaches one of the outcomes.
const JOURNEY: CaseStatus[] = ["reported", "accepted", "on_the_way", "reached", "in_treatment"];

const time = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

async function CaseContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: c } = await supabase.from("cases").select("*").eq("id", id).maybeSingle();
  if (!c) notFound();

  const [{ data: events }, { data: org }] = await Promise.all([
    supabase.from("case_events").select("status, note, created_at").eq("case_id", id).order("created_at"),
    c.assigned_org_id
      ? supabase.from("organizations").select("name, phone").eq("id", c.assigned_org_id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const status = c.status as CaseStatus;
  const closed = isClosed(status);
  const animal = ANIMALS.find((a) => a.value === c.animal_type);
  const photoUrl = c.photo_path ? supabase.storage.from("case-photos").getPublicUrl(c.photo_path).data.publicUrl : null;
  const doneAt = new Map((events ?? []).map((e) => [e.status as CaseStatus, e]));
  // eslint-disable-next-line react-hooks/purity -- server component, evaluated per request
  const waitingMins = Math.floor((Date.now() - new Date(c.created_at).getTime()) / 60000);
  const unanswered = status === "reported" && waitingMins >= 10;

  // Steps shown: the journey up to where we are, then the outcome if closed.
  const steps: CaseStatus[] = [...JOURNEY];
  if (closed) steps.push(status);

  return (
    <div className="mx-auto max-w-xl px-5 py-8">
      <LiveRefresh caseId={id} />
      <Link href="/cases" className="text-sm text-teal-deep hover:underline">← My cases</Link>

      <div className="mt-3 overflow-hidden rounded-2xl border border-line bg-paper">
        {photoUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photoUrl} alt={`Reported ${animal?.label ?? "animal"}`} className="h-56 w-full object-cover" />
        )}
        <div className="p-5">
          <p className="text-sm text-muted">Case #{id.slice(0, 8)} · reported {time(c.created_at)}</p>
          <h1 className="mt-1 text-3xl font-semibold text-teal-deep">
            {animal?.emoji} {animal?.label ?? "Animal"}
          </h1>
          <p className={`mt-3 inline-block rounded-full px-4 py-1.5 text-sm font-semibold ${closed ? "bg-teal-soft text-teal-deep" : "bg-marigold-soft"}`}>
            {STATUS_LABEL[status]}
          </p>
          <p className="mt-2 text-muted">{STATUS_HINT[status]}</p>
          {c.description && <p className="mt-3 text-sm">“{c.description}”</p>}
          {c.landmark && <p className="mt-1 text-sm text-muted">Near {c.landmark}</p>}
        </div>
      </div>

      {unanswered && (
        <div role="status" className="mt-4 rounded-2xl bg-marigold-soft p-4 text-sm">
          <p className="font-semibold">No team has accepted yet ({waitingMins} min).</p>
          <p className="mt-1 text-ink/80">
            We&apos;re still looking. Please also call a local animal helpline.
          </p>
          {HELPLINES.map((h) => (
            <a key={h.phone} href={`tel:${h.phone}`} className="mt-1 block font-medium text-teal-deep underline">
              {h.name}: {h.phone}
            </a>
          ))}
        </div>
      )}

      {org && (
        <div className="mt-4 rounded-2xl border border-line bg-paper p-4 text-sm">
          <p className="text-muted">Handled by</p>
          <p className="text-lg font-semibold">{org.name}</p>
          <a href={`tel:${org.phone}`} className="font-medium text-teal-deep underline">Call {org.phone}</a>
        </div>
      )}

      <h2 className="mt-8 text-xl font-semibold text-teal-deep">Progress</h2>
      <ol className="mt-4">
        {steps.map((s, i) => {
          const ev = doneAt.get(s);
          const isCurrent = s === status;
          const last = i === steps.length - 1;
          return (
            <li key={s} className="relative flex gap-4 pb-6 last:pb-0">
              {!last && <span aria-hidden className={`absolute left-[13px] top-7 h-full w-0.5 ${ev ? "bg-teal" : "bg-line"}`} />}
              <span
                aria-hidden
                className={`z-10 grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold ${
                  ev && !isCurrent ? "bg-teal text-white" : isCurrent ? "bg-marigold text-ink ring-4 ring-marigold/30" : "border-2 border-line bg-paper"
                }`}
              >
                {ev && !isCurrent ? "✓" : ""}
              </span>
              <div>
                <p className={ev ? "font-semibold" : "text-muted"}>{STATUS_LABEL[s]}</p>
                {ev && <p className="text-sm text-muted">{time(ev.created_at)}</p>}
                {ev?.note && <p className="mt-1 text-sm">{ev.note}</p>}
              </div>
            </li>
          );
        })}
        {!closed && (
          <li className="relative flex gap-4 pt-6 text-muted">
            <span aria-hidden className="z-10 h-7 w-7 shrink-0 rounded-full border-2 border-dashed border-line bg-paper" />
            <p>Final outcome (returned to its area, adopted, or sheltered)</p>
          </li>
        )}
      </ol>

      <h2 className="mt-8 text-xl font-semibold text-teal-deep">Location</h2>
      <div className="mt-3">
        <PinMapLazy lat={c.lat} lng={c.lng} />
      </div>
    </div>
  );
}

export default function CasePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-xl px-5 py-8">
          <div className="h-72 animate-pulse rounded-2xl bg-line" />
        </div>
      }
    >
      <CaseContent params={params} />
    </Suspense>
  );
}
