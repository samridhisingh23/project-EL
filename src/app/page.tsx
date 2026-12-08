import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { HELPLINES } from "@/lib/status";

const STEPS = [
  { n: "1", title: "Report in a minute", text: "Add a photo, drop a pin, tell us what's wrong." },
  { n: "2", title: "Nearby teams are alerted", text: "The closest rescue teams get your report at once." },
  { n: "3", title: "Follow it to the end", text: "See every step, until the animal is safe." },
];

// Small pieces that depend on who is signed in load separately,
// so the rest of the page appears instantly.
async function SignInHint() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user ? (
    <p className="mt-5 text-sm">
      <Link href="/cases" className="font-medium text-teal-deep underline underline-offset-4">
        See my cases
      </Link>
    </p>
  ) : (
    <p className="mt-5 text-sm text-muted">
      You&apos;ll be asked to sign in first, so we can keep you updated on the case.
    </p>
  );
}

async function PartnerCount() {
  const supabase = await createClient();
  const { count } = await supabase.from("organizations").select("id", { count: "exact", head: true });
  return <>{count ? ` (${count} registered so far)` : ""}</>;
}

export default function Home() {
  return (
    <div className="mx-auto max-w-3xl px-5 pb-16">
      <section className="py-12 text-center sm:py-16">
        <p className="mb-3 text-sm font-medium uppercase tracking-widest text-teal">New Delhi</p>
        <h1 className="text-4xl font-semibold leading-tight text-teal-deep sm:text-5xl">
          Seen an animal in trouble?
          <br />
          Help it in minutes.
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-muted">
          Report an injured animal, get it to a nearby rescue team, and see what happens to it afterwards.
        </p>

        <div className="mt-10 flex justify-center">
          <Link
            href="/report"
            className="pulse-ring grid h-44 w-44 place-items-center rounded-full bg-coral text-center font-display text-2xl font-semibold text-white shadow-lg transition hover:bg-coral-deep active:scale-95"
          >
            Report
            <br />
            now
          </Link>
        </div>
        <Suspense fallback={<p className="mt-5 h-5" />}>
          <SignInHint />
        </Suspense>
      </section>

      <section className="rounded-2xl border border-marigold/50 bg-marigold-soft p-5 text-sm leading-relaxed">
        <p className="font-semibold text-ink">Prototype notice</p>
        <p className="mt-1 text-ink/80">
          We&apos;re still onboarding rescue partners in Delhi
          <Suspense fallback={null}>
            <PartnerCount />
          </Suspense>
          , so a report may not be answered yet. In an emergency, please also call a local animal helpline.
        </p>
        {HELPLINES.length > 0 ? (
          <ul className="mt-2 space-y-1">
            {HELPLINES.map((h) => (
              <li key={h.phone}>
                <a href={`tel:${h.phone}`} className="font-medium text-teal-deep underline">
                  {h.name}: {h.phone}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-ink/60">Verified helpline numbers will appear here.</p>
        )}
      </section>

      <section className="mt-12">
        <h2 className="mb-5 text-center text-2xl font-semibold text-teal-deep">How it works</h2>
        <ol className="grid gap-4 sm:grid-cols-3">
          {STEPS.map((s) => (
            <li key={s.n} className="rounded-2xl border border-line bg-paper p-5">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-teal-soft font-display font-semibold text-teal-deep">
                {s.n}
              </span>
              <h3 className="mt-3 text-lg font-semibold">{s.title}</h3>
              <p className="mt-1 text-sm text-muted">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <p className="mt-10 text-center text-sm text-muted">
        Are you a rescue team or NGO?{" "}
        <Link href="/join" className="font-medium text-teal-deep underline underline-offset-4">
          Join as a responder
        </Link>
      </p>
    </div>
  );
}
