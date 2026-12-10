"use client";
import * as React from "react";
import { Tooltip as P } from "radix-ui";
import { cn } from "@/lib/utils";

export function Tooltip({ content, children, side = "right" }: { content: React.ReactNode; children: React.ReactNode; side?: "top" | "right" | "bottom" | "left" }) {
  return (
    <P.Provider delayDuration={150}>
      <P.Root>
        <P.Trigger asChild>{children}</P.Trigger>
        <P.Portal>
          <P.Content side={side} sideOffset={8} className={cn("z-50 rounded-md bg-foreground px-2.5 py-1.5 text-xs text-background shadow-md")}>
            {content}
          </P.Content>
        </P.Portal>
      </P.Root>
    </P.Provider>
  );
}
