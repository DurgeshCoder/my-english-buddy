"use client";
import { useState } from "react";
import { KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { grantAccess } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Input, Label, NativeSelect } from "@/components/ui/input";
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";

/** Side drawer to open paid levels for a learner (until payments exist). */
export function GrantAccessDrawer({ userId, name }: { userId: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState("level");
  const [busy, setBusy] = useState(false);
  return (
    <Drawer direction="right" open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>
        <Button><KeyRound /> Grant access</Button>
      </DrawerTrigger>
      <DrawerContent>
        <form
          className="flex h-full flex-col"
          action={async (fd) => {
            setBusy(true);
            try {
              await grantAccess(fd);
              toast.success("Access granted");
              setOpen(false);
            } catch (e) {
              toast.error(e instanceof Error ? e.message : "Couldn't grant access");
            } finally {
              setBusy(false);
            }
          }}
        >
          <DrawerHeader>
            <DrawerTitle>Grant access</DrawerTitle>
            <DrawerDescription>Open paid levels for {name}. Payments aren&apos;t built yet, so access is given here.</DrawerDescription>
          </DrawerHeader>
          <div className="space-y-4 px-5">
            <input type="hidden" name="userId" value={userId} />
            <div>
              <Label>Access</Label>
              <NativeSelect name="kind" value={kind} onChange={(e) => setKind(e.target.value)}>
                <option value="level">One level</option>
                <option value="all_access">All levels</option>
              </NativeSelect>
            </div>
            {kind === "level" && (
              <div>
                <Label>Level</Label>
                <NativeSelect name="level">{[4, 5, 6, 7, 8, 9, 10].map((l) => <option key={l} value={l}>Level {l}</option>)}</NativeSelect>
              </div>
            )}
            <div>
              <Label>Days (0 = no expiry)</Label>
              <Input name="days" type="number" min={0} defaultValue={0} />
            </div>
            <div>
              <Label>Note</Label>
              <Input name="note" placeholder="e.g. scholarship, college pilot" />
            </div>
          </div>
          <DrawerFooter>
            <Button disabled={busy}>{busy && <Loader2 className="animate-spin" />} Grant access</Button>
            <DrawerClose asChild><Button type="button" variant="outline">Cancel</Button></DrawerClose>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
