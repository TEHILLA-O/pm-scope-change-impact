"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/cn";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export function DialogContent({
  className,
  children,
  side = "center",
  title,
  description,
}: {
  className?: string;
  children: React.ReactNode;
  side?: "center" | "left";
  title: string;
  description?: string;
}) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="overlay-motion fixed inset-0 z-40 bg-[#17233a]/40" />
      <DialogPrimitive.Content
        className={cn(
          side === "center"
            ? "modal-motion fixed left-1/2 top-1/2 z-50 w-[min(100%-2rem,32rem)] -translate-x-1/2 -translate-y-1/2 rounded-card border border-line bg-card p-5 shadow-card"
            : "sheet-motion fixed inset-y-0 left-0 z-50 w-[min(100%-3rem,18rem)] border-r border-white/10 bg-navy p-5 text-white",
          className,
        )}
      >
        <DialogPrimitive.Title className={side === "left" ? "sr-only" : "font-serif text-2xl text-ink"}>
          {title}
        </DialogPrimitive.Title>
        {description ? (
          <DialogPrimitive.Description className={side === "left" ? "sr-only" : "mt-1 text-sm leading-6 text-muted"}>
            {description}
          </DialogPrimitive.Description>
        ) : (
          <DialogPrimitive.Description className="sr-only">{title}</DialogPrimitive.Description>
        )}
        {children}
        <DialogPrimitive.Close
          className={cn(
            "press absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full",
            side === "left" ? "text-white/80" : "text-muted",
          )}
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
