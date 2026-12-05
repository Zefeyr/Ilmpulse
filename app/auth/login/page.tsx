import { Suspense } from "react";

import { LoginForm } from "@/components/login-form";

async function LoginCard({
  next,
}: {
  next: Promise<{ next?: string }>;
}) {
  const { next: target } = await next;
  return <LoginForm next={target} />;
}

export default function Page({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm">
        <Suspense fallback={<LoginForm />}>
          <LoginCard next={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
