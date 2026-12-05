import { Suspense } from "react";

import { getCurrentUser } from "@/lib/queries/user";

async function WelcomeHeader() {
  const user = await getCurrentUser();
  return (
    <h1 className="font-display text-3xl font-bold">
      Welcome back{user ? `, ${user.name}` : ""}
    </h1>
  );
}

export default function DashboardPage() {
  return (
    <div>
      <Suspense
        fallback={
          <h1 className="font-display text-3xl font-bold">Welcome back</h1>
        }
      >
        <WelcomeHeader />
      </Suspense>
      <p className="mt-1 text-sm text-on-surface-variant">
        Dashboard UI coming next — shell and theme foundation are in place.
      </p>
    </div>
  );
}
