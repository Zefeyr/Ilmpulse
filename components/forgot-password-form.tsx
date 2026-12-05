"use client";

import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MailCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

export function ForgotPasswordForm({
  className,
  ...props
}: React.ComponentPropsWithoutRef<"div">) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleForgotPassword = async (
    e: React.FormEvent<HTMLFormElement>,
  ) => {
    e.preventDefault();
    const supabase = createClient();
    setIsLoading(true);
    setError(null);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/update-password`,
      });
      if (error) throw error;
      setSuccess(true);
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : "An error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={cn("flex flex-col gap-8", className)} {...props}>
      {success ? (
        <>
          <span className="flex h-11 w-11 items-center justify-center rounded-md bg-primary/15 text-primary">
            <MailCheck size={22} />
          </span>
          <div>
            <h1 className="font-display text-3xl font-bold text-on-surface">
              Check your email
            </h1>
            <p className="mt-1.5 text-sm text-on-surface-variant">
              If an account exists for{" "}
              <span className="text-on-surface">{email}</span>, a reset link is
              on its way.
            </p>
          </div>
          <Button
            asChild
            variant="outline"
            className="h-11 border-outline-variant bg-transparent text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
          >
            <Link href="/auth/login">Back to sign in</Link>
          </Button>
        </>
      ) : (
        <>
          <div>
            <h1 className="font-display text-3xl font-bold text-on-surface">
              Reset your password
            </h1>
            <p className="mt-1.5 text-sm text-on-surface-variant">
              Enter your email and we&apos;ll send you a reset link.
            </p>
          </div>
          <form onSubmit={handleForgotPassword} className="flex flex-col gap-5">
            <div className="grid gap-2">
              <Label htmlFor="email" className="text-on-surface-variant">
                Email
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="m@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 border-outline-variant bg-surface-container-lowest text-on-surface placeholder:text-muted-foreground/60 focus-visible:border-secondary focus-visible:ring-secondary/40"
              />
            </div>
            {error && (
              <p className="rounded border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            )}
            <Button type="submit" className="h-11 w-full" disabled={isLoading}>
              {isLoading ? "Sending..." : "Send reset link"}
            </Button>
          </form>
          <p className="text-sm text-on-surface-variant">
            Remembered it?{" "}
            <Link
              href="/auth/login"
              className="font-medium text-secondary hover:underline"
            >
              Sign in
            </Link>
          </p>
        </>
      )}
    </div>
  );
}
