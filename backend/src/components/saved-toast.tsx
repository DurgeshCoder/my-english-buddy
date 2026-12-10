"use client";
import { Suspense, useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

/** Shows a toast after a form redirects with ?saved=1, then cleans the URL. */
function Inner() {
  const params = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  useEffect(() => {
    if (params.get("saved")) {
      toast.success("Saved");
      router.replace(path, { scroll: false });
    }
  }, [params, path, router]);
  return null;
}

export function SavedToast() {
  return <Suspense><Inner /></Suspense>;
}
