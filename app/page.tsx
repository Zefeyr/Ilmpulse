import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { RevealSection } from "@/components/landing/reveal-section";
import { HowItWorks } from "@/components/landing/how-it-works";
import { createClient } from "@/lib/supabase/server";

/** Bounces signed-in users straight to the app. */
async function SessionGate() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();

  if (data?.claims) {
    redirect("/dashboard");
  }
  return null;
}

export default function Home() {
  return (
    <main className="relative min-h-screen bg-surface text-on-surface">
      <Suspense fallback={null}>
        <SessionGate />
      </Suspense>

      {/* Ambient background: soft glows + subtle grid (matches auth pages) */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 55% 45% at 15% 20%, rgba(78,222,163,0.07), transparent 65%), radial-gradient(ellipse 50% 45% at 85% 70%, rgba(173,198,255,0.05), transparent 60%)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "linear-gradient(#2A3342 1px, transparent 1px), linear-gradient(90deg, #2A3342 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage:
            "radial-gradient(ellipse 80% 55% at 50% 30%, black 30%, transparent 80%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 80% 55% at 50% 30%, black 30%, transparent 80%)",
        }}
      />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl flex-col">

      <nav className="mt-5 flex h-16 items-center justify-between px-6 sm:px-8">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-md border border-primary/40 bg-surface-container-high text-primary">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <rect x="3" y="4" width="18" height="12" rx="2" />
              <path d="M8 20h8M12 16v4" />
            </svg>
          </span>
          <span className="font-display text-lg font-bold">Ilmpulse</span>
        </div>
        <div className="flex items-center gap-2.5">
          <Button
            asChild
            variant="outline"
            className="h-10 border-outline-variant bg-transparent px-5 text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
          >
            <Link href="/auth/login">Sign in</Link>
          </Button>
          <Button asChild className="h-10 px-5">
            <Link href="/auth/sign-up">Sign up</Link>
          </Button>
        </div>
      </nav>

      <section className="mx-auto flex min-h-[60vh] w-full max-w-3xl flex-1 flex-col items-center justify-center gap-6 px-6 py-24 text-center">
        <span
          className="anim-enter-sm rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary"
          style={{ animationDelay: "0ms" }}
        >
          AI-curated tech intelligence
        </span>
        <h1
          className="anim-enter font-display text-4xl font-bold leading-tight sm:text-5xl"
          style={{ animationDelay: "80ms" }}
        >
          Stop drowning in tech news.
          <br />
          <span className="text-primary">Start learning what matters.</span>
        </h1>
        <p
          className="anim-enter max-w-xl text-sm leading-relaxed text-on-surface-variant sm:text-base"
          style={{ animationDelay: "160ms" }}
        >
          Ilmpulse aggregates trending research papers, GitHub tools, and
          system architectures into AI-summarized signal — then turns any
          discovery into a structured, trackable learning plan.
        </p>
        <div
          className="anim-enter flex flex-wrap items-center justify-center gap-3"
          style={{ animationDelay: "240ms" }}
        >
          <Button asChild size="lg" className="group gap-2">
            <Link href="/auth/sign-up">
              Get started
              <ArrowRight
                size={16}
                className="transition-transform group-hover:translate-x-1"
              />
            </Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="border-outline-variant bg-transparent text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
          >
            <Link href="/auth/login">I already have an account</Link>
          </Button>
        </div>
      </section>

      <RevealSection />

      <HowItWorks />

      <footer className="px-6 py-8 text-center text-xs text-muted-foreground">
        Built with ILMUcode • Ilmpulse © 2026
      </footer>
      </div>
    </main>
  );
}

