"use client";

import { useState, useTransition } from "react";
import { setDealEmails } from "./actions";

// Opt-in for the good deals email. Saved as soon as the box is ticked or unticked.
export function DealEmailsForm({ initial }: { initial: boolean }) {
  const [checked, setChecked] = useState(initial);
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [pending, startTransition] = useTransition();

  const onChange = (wanted: boolean) => {
    setChecked(wanted);
    setStatus("idle");
    startTransition(async () => {
      const { ok } = await setDealEmails(wanted).catch(() => ({ ok: false }));
      if (!ok) setChecked(!wanted);
      setStatus(ok ? "saved" : "error");
    });
  };

  return (
    <div className="deal-emails" id="emails">
      <label className="check">
        <input
          type="checkbox"
          checked={checked}
          disabled={pending}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span>Email me good deals on used plugins</span>
      </label>
      <p className="hint check-hint" role="status">
        {status === "saved"
          ? checked
            ? "Saved. You'll get our next selection."
            : "Saved. You won't get these emails."
          : status === "error"
            ? "Something went wrong. Please try again."
            : "Optional, twice a month at most. Unsubscribe any time."}
      </p>
    </div>
  );
}
