"use client";

import { useState, useTransition } from "react";
import { Check, Eye, EyeOff, LoaderCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { changePassword } from "@/app/actions/profile";
import { cn } from "@/lib/utils";

const MIN_PASSWORD_LENGTH = 8;

/** Change-password form; session-based updateUser via server action. */
export function PasswordForm() {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<
    { kind: "ok" | "error"; message: string } | null
  >(null);

  const mismatch =
    confirmPassword.length > 0 && confirmPassword !== newPassword;
  const tooShort = newPassword.length > 0 && newPassword.length < MIN_PASSWORD_LENGTH;
  const canSubmit =
    newPassword.length >= MIN_PASSWORD_LENGTH &&
    confirmPassword === newPassword &&
    !pending;

  const handleChange = () => {
    setFeedback(null);
    startTransition(async () => {
      const result = await changePassword(newPassword);
      if (result.ok) {
        setNewPassword("");
        setConfirmPassword("");
        setFeedback({ kind: "ok", message: "Password updated successfully." });
      } else {
        setFeedback({ kind: "error", message: result.error ?? "Update failed." });
      }
    });
  };

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (canSubmit) handleChange();
      }}
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="new-password" className="text-on-surface-variant">
          New password
        </Label>
        <div className="relative">
          <Input
            id="new-password"
            type={showPassword ? "text" : "password"}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            autoComplete="new-password"
            minLength={MIN_PASSWORD_LENGTH}
            required
            className="border-outline-variant bg-surface-container-lowest pr-10 text-on-surface"
          />
          <button
            type="button"
            aria-label={showPassword ? "Hide password" : "Show password"}
            onClick={() => setShowPassword((s) => !s)}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-on-surface-variant transition-colors hover:text-on-surface"
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
        {tooShort && (
          <p className="text-xs text-error">
            At least {MIN_PASSWORD_LENGTH} characters.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="confirm-password" className="text-on-surface-variant">
          Confirm new password
        </Label>
        <Input
          id="confirm-password"
          type={showPassword ? "text" : "password"}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          autoComplete="new-password"
          required
          className={cn(
            "border-outline-variant bg-surface-container-lowest text-on-surface",
            mismatch && "border-destructive/60",
          )}
        />
        {mismatch && <p className="text-xs text-error">Passwords do not match.</p>}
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

      <Button
        type="submit"
        disabled={!canSubmit}
        className="w-fit gap-1.5"
      >
        {pending ? (
          <LoaderCircle size={14} className="animate-spin" />
        ) : (
          <Check size={14} />
        )}
        Update password
      </Button>
    </form>
  );
}
