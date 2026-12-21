"use client";

import { useState } from "react";

export function AiNote({ kind, data, label }: { kind: "market" | "report"; data: string; label: string }) {
  const [text, setText] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "off" | "error">("idle");
  const [error, setError] = useState("");

  async function run() {
    setState("loading");
    setError("");
    try {
      const res = await fetch("/api/take", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, data }),
      });
      const json = await res.json();
      if (json.off) return setState("off");
      if (!res.ok) throw new Error(json.error || "The note didn't finish. Try again.");
      setText(json.text);
      setState("idle");
    } catch (e) {
      setError(e instanceof Error ? e.message : "The note didn't finish. Try again.");
      setState("error");
    }
  }

  return (
    <div className="rounded-xl border border-edge p-4">
      {text ? (
        <div className="max-w-[68ch] space-y-3 whitespace-pre-wrap text-[15.5px] leading-relaxed text-text/90">{text}</div>
      ) : (
        <button
          type="button"
          onClick={run}
          disabled={state === "loading"}
          className="w-full rounded-lg bg-card px-4 py-2.5 text-[14px] font-semibold text-text hover:bg-raise transition-transform active:scale-[0.98] disabled:opacity-50"
        >
          {state === "loading" ? "Thinking…" : label}
        </button>
      )}
      {state === "off" && (
        <p className="mt-2 text-[14px] text-muted">AI notes aren&apos;t switched on for this site yet.</p>
      )}
      {state === "error" && <p className="mt-2 text-[14px] text-no">{error}</p>}
      {text && <p className="mt-3 text-[12px] text-muted">Written by AI from the numbers above. Not advice; check it.</p>}
    </div>
  );
}
