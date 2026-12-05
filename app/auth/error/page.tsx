import { CircleAlert } from "lucide-react";
import { Suspense } from "react";

async function ErrorContent({
  searchParams,
}: {
  searchParams: Promise<{ error: string }>;
}) {
  const params = await searchParams;

  return params?.error ? (
    <p className="text-sm text-muted-foreground">Code error: {params.error}</p>
  ) : (
    <p className="text-sm text-muted-foreground">
      An unspecified error occurred.
    </p>
  );
}

export default function Page({
  searchParams,
}: {
  searchParams: Promise<{ error: string }>;
}) {
  return (
    <div className="flex flex-col gap-8">
      <span className="flex h-11 w-11 items-center justify-center rounded-md bg-destructive/15 text-destructive">
        <CircleAlert size={22} />
      </span>
      <div>
        <h1 className="font-display text-3xl font-bold text-on-surface">
          Sorry, something went wrong.
        </h1>
        <div className="mt-1.5">
          <Suspense>
            <ErrorContent searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
