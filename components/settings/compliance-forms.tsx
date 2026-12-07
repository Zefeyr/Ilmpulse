"use client";

import { useState, useTransition } from "react";
import { LoaderCircle, PlusCircle } from "lucide-react";

import { deleteAccount, recordRealUserConsent } from "@/app/actions/consent";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ConsentRow {
  real_user_name: string;
  real_user_email: string | null;
  consented_at: string;
}

/**
 * Real User consent (Hackathon T&Cs 16.1-16.3): the user records that their
 * Real User agreed to use the Build and appear in demo/recordings BEFORE
 * using it. Stored as evidence in real_user_consents.
 */
export function RealUserConsentForm({ initial }: { initial: ConsentRow[] }) {
  const [rows, setRows] = useState(initial);
  const [formOpen, setFormOpen] = useState(initial.length === 0);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [recording, setRecording] = useState(false);
  const [demo, setDemo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  const save = () => {
    setError(null);
    startTransition(async () => {
      const result = await recordRealUserConsent({
        realUserName: name,
        realUserEmail: email || undefined,
        agreedToRecording: recording,
        agreedToDemo: demo,
      });
      if (!result.ok) {
        setError(result.error ?? "Couldn't save the consent record.");
        return;
      }
      setRows((prev) => [
        ...prev.filter(
          (r) => r.real_user_email !== (email.trim().toLowerCase() || null),
        ),
        {
          real_user_name: name.trim(),
          real_user_email: email.trim().toLowerCase() || null,
          consented_at: new Date().toISOString(),
        },
      ]);
      setSaved(true);
      setName("");
      setEmail("");
      setRecording(false);
      setDemo(false);
      setFormOpen(false);
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed text-on-surface-variant">
        Before your Real User uses the app, record their agreement here
        (required by the hackathon terms, sections 16.1–16.3). This is your
        proof of consent if the organisers ask for it — keep it up to date.
      </p>

      {rows.length > 0 && (
        <ul className="flex flex-col gap-2">
          {rows.map((r) => (
            <li
              key={r.real_user_email ?? r.real_user_name}
              className="flex items-center justify-between gap-4 rounded-md border border-outline-variant bg-surface-container-low px-3 py-2.5"
            >
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-medium text-on-surface">
                  {r.real_user_name}
                  {r.real_user_email && (
                    <span className="ml-2 font-mono text-xs text-on-surface-variant">
                      {r.real_user_email}
                    </span>
                  )}
                </span>
                <span className="text-xs text-on-surface-variant">
                  Consent recorded{" "}
                  {new Date(r.consented_at).toLocaleDateString("en-US", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
              </div>
              <span className="shrink-0 rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-medium text-primary">
                Recorded
              </span>
            </li>
          ))}
        </ul>
      )}

      {!formOpen ? (
        <Button
          variant="outline"
          size="sm"
          className="w-fit gap-1.5 border-outline-variant bg-surface-container-low text-on-surface-variant hover:border-primary/60 hover:text-primary"
          onClick={() => {
            setFormOpen(true);
            setSaved(false);
          }}
        >
          <PlusCircle size={14} />
          Record another Real User
        </Button>
      ) : (
        <div className="flex flex-col gap-3 rounded-md border border-outline-variant bg-surface-container-low p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ru-name" className="text-xs">
                Real User name
              </Label>
              <Input
                id="ru-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Who is this for?"
                maxLength={120}
                className="border-outline-variant bg-surface-container-lowest"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ru-email" className="text-xs">
                Real User email (optional — used as the record key)
              </Label>
              <Input
                id="ru-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="theiremail@example.com"
                className="border-outline-variant bg-surface-container-lowest"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2.5 text-xs leading-relaxed text-on-surface-variant">
            <label className="flex cursor-pointer items-start gap-2.5">
              <Checkbox
                checked={recording}
                onCheckedChange={(v) => setRecording(v === true)}
                className="mt-0.5 border-outline-variant data-[state=checked]:border-primary data-[state=checked]:bg-primary"
              />
              <span>
                My Real User agreed to use this app and to being recorded
                (screenshots, demo video, statements) for the hackathon
                submission.
              </span>
            </label>
            <label className="flex cursor-pointer items-start gap-2.5">
              <Checkbox
                checked={demo}
                onCheckedChange={(v) => setDemo(v === true)}
                className="mt-0.5 border-outline-variant data-[state=checked]:border-primary data-[state=checked]:bg-primary"
              />
              <span>
                My Real User agreed that their usage may be shown to the
                organisers as proof of use.
              </span>
            </label>
          </div>

          {error && (
            <p className="text-xs text-destructive" role="alert">
              {error}
            </p>
          )}
          {saved && !error && (
            <p className="text-xs text-primary" role="status">
              Consent recorded.
            </p>
          )}

          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={save}
              disabled={
                pending || !name.trim() || !recording || !demo
              }
              className="gap-1.5"
            >
              {pending && (
                <LoaderCircle size={14} className="animate-spin" />
              )}
              Record consent
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="border-outline-variant bg-transparent text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
              onClick={() => setFormOpen(false)}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Self-service account deletion (PDPA data-erasure right). */
export function DeleteAccountButton() {
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm leading-relaxed text-on-surface-variant">
        Deletes your account and all your data (plans, tasks, saves, consent
        records) immediately and permanently. This cannot be undone.
      </p>
      {!confirming ? (
        <Button
          variant="outline"
          size="sm"
          className="w-fit border-outline-variant bg-transparent text-on-surface-variant hover:border-error/60 hover:text-error"
          onClick={() => setConfirming(true)}
        >
          Delete my account
        </Button>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-error">
            Are you sure? This is permanent.
          </span>
          <Button
            size="sm"
            variant="destructive"
            disabled={pending}
            onClick={() => startTransition(async () => {
              await deleteAccount();
            })}
          >
            {pending ? (
              <>
                <LoaderCircle size={14} className="animate-spin" />
                Deleting…
              </>
            ) : (
              "Yes, delete everything"
            )}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="border-outline-variant bg-transparent text-on-surface-variant"
            onClick={() => setConfirming(false)}
          >
            Keep my account
          </Button>
        </div>
      )}
    </div>
  );
}
