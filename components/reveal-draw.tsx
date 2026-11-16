"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { revealDraw } from "@/app/actions";
import { alertBox, primaryOnSnow, secondaryOnSnow } from "@/lib/ui";

export type DrawPair = { giverId: string; giver: string; receiver: string };

// The organiser's button that shows every pair to the group. It can't be undone.
export function RevealDraw({ groupId }: { groupId: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function reveal() {
    setPending(true);
    setError(null);
    const result = await revealDraw(groupId);
    if (!result.ok) {
      setError(result.message);
      setPending(false);
      setConfirming(false);
      return;
    }
    router.refresh();
  }

  if (!confirming) {
    return (
      <div className="flex flex-col gap-2.5">
        {error && (
          <p role="alert" className={alertBox}>
            {error}
          </p>
        )}
        <button type="button" onClick={() => setConfirming(true)} className={secondaryOnSnow}>
          Reveal the draw
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2.5" role="group" aria-label="Confirm the reveal">
      <p className="text-[13px] leading-[1.45]">
        Show everyone who gives to whom? Every Santa, yours too, stops being a secret. This
        can&apos;t be undone.
      </p>
      <div className="flex gap-2.5">
        <button
          type="button"
          disabled={pending}
          onClick={() => setConfirming(false)}
          className={secondaryOnSnow}
        >
          Not yet
        </button>
        <button type="button" disabled={pending} onClick={reveal} className={primaryOnSnow}>
          {pending ? "Revealing…" : "Reveal"}
        </button>
      </div>
    </div>
  );
}

export function DrawList({ pairs, myId }: { pairs: DrawPair[]; myId: string }) {
  return (
    <section className="flex flex-col gap-2.5" aria-labelledby="draw-list">
      <h2 id="draw-list" className="font-display text-xl font-extrabold tracking-[-0.01em]">
        Who gives to whom
      </h2>
      <ul className="flex flex-col gap-2">
        {pairs.map((p) => (
          <li
            key={p.giverId}
            className={`flex items-center gap-2 rounded-2xl border-[1.5px] bg-card px-3.5 py-3 text-[15px] ${p.giverId === myId ? "border-ink" : "border-card-line"}`}
          >
            <span className="min-w-0 truncate font-bold">{p.giver}</span>
            <span aria-hidden="true" className="shrink-0 text-ink-soft">
              →
            </span>
            <span className="sr-only">gives to</span>
            <span className="min-w-0 truncate">{p.receiver}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
