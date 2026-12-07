"use client";

import { useState, useTransition } from "react";
import { Check, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateDisplayName } from "@/app/actions/profile";
import { cn } from "@/lib/utils";

const MAX_NAME_LENGTH = 60;

/** Display-name editor; persists to auth user_metadata via server action. */
export function ProfileForm({ currentName }: { currentName: string }) {
  const [name, setName] = useState(currentName.slice(0, MAX_NAME_LENGTH));
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const [feedback, setFeedback] = useState<
    { kind: "ok" | "error"; message: string } | null
  >(null);

  const handleSave = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setFeedback({ kind: "error", message: "Display name is required." });
      return;
    }
    setFeedback(null);
    startTransition(async () => {
      const result = await updateDisplayName(trimmed);
      if (result.ok) {
        // Re-fetch server components so the topbar/user-menu name updates
        // without a full page reload.
        router.refresh();
        setFeedback({ kind: "ok", message: "Display name updated." });
      } else {
        setFeedback({ kind: "error", message: result.error ?? "Update failed." });
      }
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="display-name" className="text-on-surface-variant">
          Display name
        </Label>
        <div className="flex gap-2">
          <Input
            id="display-name"
            value={name}
            maxLength={MAX_NAME_LENGTH}
            onChange={(e) =>
              setName(e.target.value.slice(0, MAX_NAME_LENGTH))
            }
            className="border-outline-variant bg-surface-container-lowest text-on-surface"
          />
          <Button
            onClick={handleSave}
            disabled={pending || name.trim() === currentName.trim() || !name.trim()}
            className="shrink-0 gap-1.5"
          >
            {pending ? (
              <LoaderCircle size={14} className="animate-spin" />
            ) : (
              <Check size={14} />
            )}
            Save
          </Button>
        </div>
        <span
          className={cn(
            "self-end font-mono text-[11px]",
            name.length >= MAX_NAME_LENGTH
              ? "text-error"
              : "text-on-surface-variant/70",
          )}
        >
          {name.length}/{MAX_NAME_LENGTH}
        </span>
      </div>
      {feedback && (
        <p
          className={cn(
            "rounded border px-3 py-2 text-xs",
            feedback.kind === "ok"
              ? "border-primary/40 bg-primary/10 text-primary"
              : "border-destructive/40 bg-destructive/10 text-destructive",
          )}
        >
          {feedback.message}
        </p>
      )}
    </div>
  );
}
