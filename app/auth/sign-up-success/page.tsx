import Link from "next/link";
import { MailCheck } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function Page() {
  return (
    <div className="flex flex-col gap-8">
      <span className="flex h-11 w-11 items-center justify-center rounded-md bg-primary/15 text-primary">
        <MailCheck size={22} />
      </span>
      <div>
        <h1 className="font-display text-3xl font-bold text-on-surface">
          Thank you for signing up!
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-on-surface-variant">
          We&apos;ve sent a confirmation link to your email address. Click it
          to activate your account, then sign in to start building your
          learning plans.
        </p>
      </div>
      <Button asChild className="h-11">
        <Link href="/auth/login">Back to sign in</Link>
      </Button>
    </div>
  );
}
