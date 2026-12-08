"use client";

import { cn, safeRedirect } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Link from "next/link";
import { useState } from "react";

export function LoginForm({
  className,
  next,
  ...props
}: React.ComponentPropsWithoutRef<"div"> & { next?: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const supabase = createClient();
    setIsLoading(true);
    setError(null);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      // Full page load, not a client-side navigation: the session identity
      // just changed, and per-session App Shell caches + in-memory provider
      // state must be rebuilt for the new identity — a soft push can render
      // inside the previous session's shell.
      window.location.assign(safeRedirect(next));
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : "An error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={cn("flex flex-col gap-8", className)} {...props}>
      <div>
        <h1 className="font-display text-3xl font-bold text-on-surface">
          Sign in
        </h1>
        <p className="mt-1.5 text-sm text-on-surface-variant">
          Welcome back. Enter your credentials to continue.
        </p>
      </div>

      <form onSubmit={handleLogin} className="flex flex-col gap-5">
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
        <div className="grid gap-2">
          <div className="flex items-center">
            <Label htmlFor="password" className="text-on-surface-variant">
              Password
            </Label>
            <Link
              href="/auth/forgot-password"
              className="ml-auto text-xs text-secondary hover:underline"
            >
              Forgot your password?
            </Link>
          </div>
          <Input
            id="password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-11 border-outline-variant bg-surface-container-lowest text-on-surface focus-visible:border-secondary focus-visible:ring-secondary/40"
          />
        </div>

        {error && (
          <p className="rounded border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}

        <Button type="submit" className="h-11 w-full" disabled={isLoading}>
          {isLoading ? "Signing in..." : "Sign in"}
        </Button>
      </form>

      <p className="text-sm text-on-surface-variant">
        Don&apos;t have an account?{" "}
        <Link href="/auth/sign-up" className="font-medium text-secondary hover:underline">
          Create one
        </Link>
      </p>
    </div>
  );
}
