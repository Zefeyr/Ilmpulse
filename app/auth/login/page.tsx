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
    <Suspense fallback={<LoginForm />}>
      <LoginCard next={searchParams} />
    </Suspense>
  );
}
