"use client";
import { useEffect } from "react";
import { RotateCcw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Shown instead of a blank crash page when an admin page fails to load. */
export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  const dev = process.env.NODE_ENV !== "production";
  const hint = /DATABASE_URL|database|ECONNREFUSED|ENOTFOUND/i.test(error.message)
    ? "Check DATABASE_URL in backend/.env and your internet connection."
    : /does not exist|relation|column/i.test(error.message)
      ? "The database is out of date. Run `npm run db:push` in the backend folder."
      : /Missing environment variable/i.test(error.message)
        ? "Add the missing key to backend/.env and restart `npm run dev`."
        : null;
  return (
    <div className="mx-auto mt-10 max-w-xl rounded-2xl border border-rose-500/30 bg-rose-500/5 p-6">
      <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
        <TriangleAlert className="size-5" />
        <h2 className="text-lg font-semibold">This page couldn&apos;t load</h2>
      </div>
      <p className="mt-3 break-words text-sm">{dev || !error.digest ? error.message : "An error happened on the server. The details are in the server log."}</p>
      {hint && <p className="mt-2 text-sm text-muted-foreground">{hint}</p>}
      {error.digest && <p className="mt-2 text-xs text-muted-foreground">Reference: {error.digest}</p>}
      <Button className="mt-4" variant="secondary" onClick={reset}><RotateCcw /> Try again</Button>
    </div>
  );
}
