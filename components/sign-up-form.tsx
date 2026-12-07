"use client";

import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function SignUpForm({
  className,
  ...props
}: React.ComponentPropsWithoutRef<"div">) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [repeatPassword, setRepeatPassword] = useState("");
  const [pdpaConsent, setPdpaConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSignUp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const supabase = createClient();
    setIsLoading(true);
    setError(null);

    if (password !== repeatPassword) {
      setError("Passwords do not match");
      setIsLoading(false);
      return;
    }

    if (!pdpaConsent) {
      setError("Please agree to the PDPA data processing notice to continue.");
      setIsLoading(false);
      return;
    }

    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/confirm`,
          data: {
            pdpa_consent: true,
            pdpa_accepted_at: new Date().toISOString(),
          },
        },
      });
      if (error) throw error;
      router.push("/auth/sign-up-success");
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : "An error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  const inputClasses =
    "h-11 border-outline-variant bg-surface-container-lowest text-on-surface placeholder:text-muted-foreground/60 focus-visible:border-secondary focus-visible:ring-secondary/40";

  return (
    <div className={cn("flex flex-col gap-8", className)} {...props}>
      <div>
        <h1 className="font-display text-3xl font-bold text-on-surface">
          Create your account
        </h1>
        <p className="mt-1.5 text-sm text-on-surface-variant">
          Start turning tech signal into learning plans.
        </p>
      </div>

      <form onSubmit={handleSignUp} className="flex flex-col gap-5">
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
            className={inputClasses}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="password" className="text-on-surface-variant">
            Password
          </Label>
          <Input
            id="password"
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClasses}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="repeat-password" className="text-on-surface-variant">
            Confirm password
          </Label>
          <Input
            id="repeat-password"
            type="password"
            required
            value={repeatPassword}
            onChange={(e) => setRepeatPassword(e.target.value)}
            className={inputClasses}
          />
        </div>

        {/* PDPA & Hackathon Real User Consent Checkbox */}
        <div className="flex items-start gap-2.5">
          <Checkbox
            id="pdpa-consent"
            checked={pdpaConsent}
            onCheckedChange={(v) => setPdpaConsent(v === true)}
            className="mt-0.5 border-outline-variant data-[state=checked]:border-primary data-[state=checked]:bg-primary"
          />
          <Label
            htmlFor="pdpa-consent"
            className="text-xs leading-relaxed font-normal text-muted-foreground"
          >
            I consent to the collection and processing of my email and
            learning plan data in accordance with Malaysia&apos;s Personal Data
            Protection Act 2010 (PDPA) for the ILMUcode: Jom Bina Hackathon
            prototype, as described in the{" "}
            <a
              href="https://www.ytl.com/privacypolicy/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-secondary underline hover:text-primary"
            >
              organiser&apos;s privacy notice
            </a>
            .
          </Label>
        </div>

        {error && (
          <p className="rounded border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}
        <Button
          type="submit"
          className="h-11 w-full"
          disabled={isLoading || !pdpaConsent}
        >
          {isLoading ? "Creating an account..." : "Create account"}
        </Button>
      </form>

      <p className="text-sm text-on-surface-variant">
        Already have an account?{" "}
        <Link href="/auth/login" className="font-medium text-secondary hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
