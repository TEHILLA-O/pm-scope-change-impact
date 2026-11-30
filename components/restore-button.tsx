"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { restoreSampleDesk } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";

export function RestoreButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();

  return (
    <>
      <Button type="button" variant="quiet" onClick={() => setOpen(true)}>
        Restore sample desk
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          title="Restore the sample desk"
          description="This replaces the current log with the original Harbor Pine projects, requests, and decisions."
        >
          <div className="mt-4 flex justify-end gap-2">
            <Button type="button" variant="quiet" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="rose"
              disabled={pending}
              onClick={() => {
                start(async () => {
                  const result = await restoreSampleDesk();
                  if (!result.ok) {
                    toast(result.error);
                    return;
                  }
                  setOpen(false);
                  toast("Sample desk restored.");
                  router.refresh();
                });
              }}
            >
              {pending ? "Restoring" : "Restore"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
