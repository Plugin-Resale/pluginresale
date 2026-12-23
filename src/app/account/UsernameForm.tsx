"use client";

import Link from "@/components/Link";
import { useActionState } from "react";
import { saveUsername, type UsernameState } from "./actions";

export function UsernameForm({
  current,
  termsAccepted,
  next,
}: {
  current: string | null;
  termsAccepted: boolean;
  next?: string;
}) {
  const [state, action, pending] = useActionState<UsernameState, FormData>(saveUsername, {
    status: "idle",
  });

  return (
    <form action={action}>
      {next && <input type="hidden" name="next" value={next} />}
      <label className="label" htmlFor="username">
        Username
      </label>
      <input
        className="input"
        id="username"
        name="username"
        defaultValue={current ?? ""}
        placeholder="e.g. synth_lover"
        autoComplete="username"
        minLength={3}
        maxLength={20}
        pattern="[a-zA-Z0-9_]{3,20}"
        required
      />
      <p className="hint">Shown publicly on your listings and reviews.</p>
      {!termsAccepted && (
        <label className="check form-check">
          <input type="checkbox" name="accept_terms" required />
          <span>
            I&apos;m 18 or older and I agree to the{" "}
            <Link href="/terms" target="_blank">
              Terms of Service
            </Link>
            . I&apos;ve read the{" "}
            <Link href="/privacy" target="_blank">
              Privacy Policy
            </Link>
            .
          </span>
        </label>
      )}
      {!current && (
        <label className="check form-check">
          <input type="checkbox" name="deal_emails" />
          <span>
            Email me good deals on used plugins (optional, twice a month at most, unsubscribe any
            time).
          </span>
        </label>
      )}
      <button className="btn btn-primary btn-block" type="submit" disabled={pending}>
        {pending ? "Saving…" : next ? "Save and continue" : "Save username"}
      </button>
      {state.status === "saved" && (
        <p className="notice notice-success">Saved. You are now @{state.message}.</p>
      )}
      {state.status === "error" && <p className="notice notice-error">{state.message}</p>}
    </form>
  );
}
