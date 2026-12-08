"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { createClient } from "@/lib/supabase/client";
import { ANIMALS } from "@/lib/status";
import { DELHI, type LatLng } from "@/components/PinMap";

const PinMap = dynamic(() => import("@/components/PinMap"), {
  ssr: false,
  loading: () => <div className="h-72 w-full animate-pulse rounded-2xl bg-line" />,
});

// Rough bounding box of Delhi NCT, used only to show a friendly warning.
const inDelhi = (p: LatLng) => p.lat > 28.4 && p.lat < 28.89 && p.lng > 76.83 && p.lng < 77.35;

const MAX_PHOTO_MB = 8;

export default function ReportForm() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [animal, setAnimal] = useState<string>("");
  const [pos, setPos] = useState<LatLng>(DELHI);
  const [located, setLocated] = useState(false);
  const [landmark, setLandmark] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function pickPhoto(file: File | undefined) {
    setError(null);
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("Please choose a photo.");
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) return setError(`Photo is too large (max ${MAX_PHOTO_MB} MB).`);
    setPhoto(file);
    setPreview(URL.createObjectURL(file));
  }

  function useMyLocation() {
    setError(null);
    if (!navigator.geolocation) return setError("Your browser can't share location. Drag the pin instead.");
    navigator.geolocation.getCurrentPosition(
      (g) => {
        setPos({ lat: g.coords.latitude, lng: g.coords.longitude });
        setLocated(true);
      },
      () => setError("Couldn't get your location. Drag the pin to the animal instead."),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  async function submit() {
    if (!photo || !animal) return;
    setBusy(true);
    setError(null);
    const supabase = createClient();
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Please sign in again.");

      const ext = photo.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
      const path = `${user.id}/${crypto.randomUUID()}.${ext}`;
      const up = await supabase.storage.from("case-photos").upload(path, photo, { contentType: photo.type });
      if (up.error) throw up.error;

      const { data, error } = await supabase.rpc("create_case", {
        p_animal: animal,
        p_description: note.trim() || null,
        p_landmark: landmark.trim() || null,
        p_lat: pos.lat,
        p_lng: pos.lng,
        p_photo_path: path,
      });
      if (error) throw error;
      router.push(`/cases/${data}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  const btn = "rounded-full px-6 py-3 font-semibold transition disabled:opacity-50";
  const primary = `${btn} bg-teal text-white hover:bg-teal-deep`;
  const ghost = `${btn} border border-line bg-paper text-ink hover:bg-teal-soft`;

  return (
    <div>
      <ol className="mb-6 flex items-center gap-2 text-sm" aria-label="Progress">
        {["Photo", "Location", "Details"].map((label, i) => (
          <li key={label} className="flex flex-1 items-center gap-2" aria-current={step === i + 1 ? "step" : undefined}>
            <span
              className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-semibold ${
                step > i + 1 ? "bg-teal text-white" : step === i + 1 ? "bg-marigold text-ink" : "bg-line text-muted"
              }`}
            >
              {step > i + 1 ? "✓" : i + 1}
            </span>
            <span className={step === i + 1 ? "font-semibold" : "text-muted"}>{label}</span>
            {i < 2 && <span className="h-px flex-1 bg-line" />}
          </li>
        ))}
      </ol>

      {step === 1 && (
        <section>
          <h1 className="text-3xl font-semibold text-teal-deep">Show us the animal</h1>
          <p className="mt-1 text-muted">A clear photo helps the team find and treat it.</p>

          <label className="mt-5 block cursor-pointer overflow-hidden rounded-2xl border-2 border-dashed border-line bg-paper text-center hover:border-teal">
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="Selected animal" className="max-h-72 w-full object-cover" />
            ) : (
              <span className="block px-6 py-14">
                <span className="block text-4xl" aria-hidden>📷</span>
                <span className="mt-2 block font-semibold text-teal-deep">Take or choose a photo</span>
              </span>
            )}
            <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => pickPhoto(e.target.files?.[0])} />
          </label>
          {preview && <p className="mt-2 text-sm text-muted">Tap the photo to change it.</p>}

          <h2 className="mt-6 text-lg font-semibold">What animal is it?</h2>
          <div className="mt-2 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Animal type">
            {ANIMALS.map((a) => (
              <button
                key={a.value}
                type="button"
                role="radio"
                aria-checked={animal === a.value}
                onClick={() => setAnimal(a.value)}
                className={`rounded-2xl border px-2 py-3 text-center transition ${
                  animal === a.value ? "border-teal bg-teal-soft font-semibold" : "border-line bg-paper hover:border-teal"
                }`}
              >
                <span className="block text-2xl" aria-hidden>{a.emoji}</span>
                {a.label}
              </button>
            ))}
          </div>
        </section>
      )}

      {step === 2 && (
        <section>
          <h1 className="text-3xl font-semibold text-teal-deep">Where is it?</h1>
          <p className="mt-1 text-muted">Drag the pin or tap the map to mark the exact spot.</p>
          <div className="mt-4">
            <PinMap value={pos} onChange={(p) => { setPos(p); setLocated(true); }} />
          </div>
          <button type="button" onClick={useMyLocation} className={`${ghost} mt-3 w-full`}>
            📍 Use my current location
          </button>
          {located && !inDelhi(pos) && (
            <p role="status" className="mt-3 rounded-lg bg-marigold-soft px-3 py-2 text-sm">
              This spot looks outside New Delhi. We only cover Delhi for now, so no team may be alerted.
            </p>
          )}
          <label className="mt-4 block text-sm font-medium">
            Nearby landmark (optional)
            <input
              className="mt-1 w-full rounded-xl border border-line bg-paper px-4 py-3 text-base outline-none focus:border-teal"
              placeholder="e.g. behind the metro station, gate 2"
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              maxLength={160}
            />
          </label>
        </section>
      )}

      {step === 3 && (
        <section>
          <h1 className="text-3xl font-semibold text-teal-deep">What&apos;s wrong?</h1>
          <p className="mt-1 text-muted">A few words about the injury and the situation.</p>
          <textarea
            className="mt-4 h-32 w-full rounded-xl border border-line bg-paper px-4 py-3 text-base outline-none focus:border-teal"
            placeholder="e.g. Limping, bleeding from the leg, can't stand."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={500}
          />
          <div className="mt-4 rounded-2xl bg-marigold-soft p-4 text-sm leading-relaxed">
            <p className="font-semibold">Stay safe while you wait</p>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-ink/80">
              <li>Injured animals may bite or kick out of fear. Keep your distance.</li>
              <li>Don&apos;t try to lift or move it unless it is in immediate danger.</li>
              <li>Keep traffic, crowds and other animals away, and stay nearby if safe.</li>
            </ul>
          </div>
        </section>
      )}

      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-coral/10 px-3 py-2 text-sm text-coral-deep">{error}</p>
      )}

      <div className="mt-8 flex items-center justify-between gap-3">
        {step > 1 ? (
          <button type="button" className={ghost} onClick={() => setStep(step - 1)} disabled={busy}>
            Back
          </button>
        ) : (
          <span />
        )}
        {step < 3 ? (
          <button
            type="button"
            className={primary}
            onClick={() => setStep(step + 1)}
            disabled={(step === 1 && (!photo || !animal)) || (step === 2 && !located)}
          >
            Next
          </button>
        ) : (
          <button type="button" className={`${btn} bg-coral text-white hover:bg-coral-deep`} onClick={submit} disabled={busy}>
            {busy ? "Sending…" : "Send report"}
          </button>
        )}
      </div>
    </div>
  );
}
