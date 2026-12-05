import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BookOpenText,
  Radio,
  TrendingUp,
} from "lucide-react";

import { Button } from "@/components/ui/button";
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
    <main className="flex min-h-screen flex-col bg-surface text-on-surface">
      <Suspense fallback={null}>
        <SessionGate />
      </Suspense>

      <nav className="flex h-14 items-center justify-between border-b border-outline-variant bg-surface-container-lowest px-6">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded border border-primary/40 bg-surface-container-high text-primary">
            <svg
              width="18"
              height="18"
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
          <span className="font-display text-sm font-bold">Ilmpulse</span>
        </div>
        <div className="flex gap-2">
          <Button
            asChild
            variant="outline"
            size="sm"
            className="border-outline-variant bg-transparent text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
          >
            <Link href="/auth/login">Sign in</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/auth/sign-up">Sign up</Link>
          </Button>
        </div>
      </nav>

      <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-6 px-6 py-24 text-center">
        <span className="rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
          AI-curated tech intelligence
        </span>
        <h1 className="font-display text-4xl font-bold leading-tight sm:text-5xl">
          Stop drowning in tech news.
          <br />
          <span className="text-primary">Start learning what matters.</span>
        </h1>
        <p className="max-w-xl text-sm leading-relaxed text-on-surface-variant sm:text-base">
          Ilmpulse aggregates trending research papers, GitHub tools, and
          system architectures into AI-summarized signal — then turns any
          discovery into a structured, trackable learning plan.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button asChild size="lg" className="gap-2">
            <Link href="/auth/sign-up">
              Get started
              <ArrowRight size={16} />
            </Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="border-outline-variant bg-transparent text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
          >
            <Link href="/auth/login">I already have an account</Link>
          </Button>
        </div>
      </section>

      <section className="mx-auto grid w-full max-w-4xl gap-4 px-6 pb-24 sm:grid-cols-3">
        <FeatureCard
          icon={<Radio size={18} className="text-secondary" />}
          title="Tech Radar"
          description="Daily AI-curated feed of papers, repos, and architectures — summarized into three-bullet insights."
        />
        <FeatureCard
          icon={<BookOpenText size={18} className="text-primary" />}
          title="Learning Hub"
          description="One click turns any feed item into a step-by-step study checklist you can track to mastery."
        />
        <FeatureCard
          icon={<TrendingUp size={18} className="text-tertiary" />}
          title="Progress & Streaks"
          description="Kanban your skills, watch completion rates climb, and keep your daily learning streak alive."
        />
      </section>

      <footer className="border-t border-outline-variant px-6 py-6 text-center text-xs text-muted-foreground">
        Built with ILMUcode • Ilmpulse © 2026
      </footer>
    </main>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <article className="flex flex-col gap-2 rounded-md border border-outline-variant bg-surface-container p-5 text-left">
      <span className="flex h-9 w-9 items-center justify-center rounded bg-surface-container-high">
        {icon}
      </span>
      <h2 className="font-display text-base font-bold text-on-surface">
        {title}
      </h2>
      <p className="text-xs leading-relaxed text-on-surface-variant">
        {description}
      </p>
    </article>
  );
}
