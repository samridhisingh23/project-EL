import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import JoinForm from "./JoinForm";

export const metadata = { title: "Join as a responder — Project EL" };

async function JoinContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: org } = user
    ? await supabase.from("organizations").select("name, status").eq("owner_id", user.id).limit(1).maybeSingle()
    : { data: null };

  if (org?.status === "approved") {
    return (
      <>
        <h1 className="text-3xl font-semibold text-teal-deep">You&apos;re approved</h1>
        <p className="mt-3 text-muted">{org.name} can now receive reports.</p>
        <Link href="/responder" className="mt-5 inline-block rounded-full bg-teal px-6 py-3 font-semibold text-white hover:bg-teal-deep">
          Open responder inbox
        </Link>
      </>
    );
  }
  if (org?.status === "pending") {
    return (
      <>
        <h1 className="text-3xl font-semibold text-teal-deep">Waiting for approval</h1>
        <p className="mt-3 text-muted">
          Thanks, {org.name}. An admin reviews every responder before they can receive reports, because reports include
          people&apos;s locations. You&apos;ll see this page change once you&apos;re approved.
        </p>
      </>
    );
  }
  if (org?.status === "rejected") {
    return (
      <>
        <h1 className="text-3xl font-semibold text-teal-deep">Not approved</h1>
        <p className="mt-3 text-muted">This application wasn&apos;t approved. Please contact the project admin.</p>
      </>
    );
  }
  return (
    <>
      <h1 className="text-3xl font-semibold text-teal-deep">Join as a responder</h1>
      <p className="mt-2 text-muted">
        For NGOs and rescue teams in New Delhi. Nearby reports reach you at once, and you update each case with one tap.
        An admin reviews every application before you can receive reports.
      </p>
      <JoinForm />
    </>
  );
}

export default function JoinPage() {
  return (
    <div className="mx-auto max-w-xl px-5 py-10">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-line" />}>
        <JoinContent />
      </Suspense>
    </div>
  );
}
