import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import SignOutButton from "./SignOutButton";

export default async function Header() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Extra links for approved responders and admins.
  let isResponder = false;
  let isAdmin = false;
  if (user) {
    const [{ count }, { data: profile }] = await Promise.all([
      supabase.from("organizations").select("id", { count: "exact", head: true }).eq("owner_id", user.id).eq("status", "approved"),
      supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
    ]);
    isResponder = (count ?? 0) > 0;
    isAdmin = profile?.role === "admin";
  }

  return (
    <header className="border-b border-line bg-paper/80 backdrop-blur">
      <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-3">
        <Link href="/" className="flex items-center gap-2 font-display text-xl font-semibold text-teal-deep">
          <span aria-hidden className="grid h-8 w-8 place-items-center rounded-full bg-teal text-base text-white">
            🐾
          </span>
          Project EL
        </Link>
        <nav className="flex items-center gap-4 text-sm font-medium">
          {user ? (
            <>
              {isAdmin && (
                <Link href="/admin" className="text-teal-deep hover:underline">
                  Admin
                </Link>
              )}
              {isResponder && (
                <Link href="/responder" className="text-teal-deep hover:underline">
                  Responder
                </Link>
              )}
              <Link href="/cases" className="text-teal-deep hover:underline">
                My cases
              </Link>
              <SignOutButton />
            </>
          ) : (
            <Link href="/login" className="rounded-full border border-teal px-4 py-1.5 text-teal-deep hover:bg-teal-soft">
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}

// Shown instantly while the signed-in state loads.
export function HeaderFallback() {
  return (
    <header className="border-b border-line bg-paper/80">
      <div className="mx-auto flex h-[57px] max-w-3xl items-center px-5">
        <span className="font-display text-xl font-semibold text-teal-deep">Project EL</span>
      </div>
    </header>
  );
}
