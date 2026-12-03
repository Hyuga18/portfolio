import { Suspense } from "react";
import { notFound } from "next/navigation";

export default async function StackStillPage() {
  if (process.env.NODE_ENV !== "production") {
    const { StackStillClient } = await import("./StackStillClient");

    return (
      <Suspense fallback={null}>
        <StackStillClient />
      </Suspense>
    );
  }

  notFound();
}
