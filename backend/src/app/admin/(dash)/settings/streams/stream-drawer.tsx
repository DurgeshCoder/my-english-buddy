"use client";
import { useState } from "react";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteStream, saveStream } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { STREAM_ICON_COMPONENTS, StreamIcon } from "@/components/stream-icon";
import { cn } from "@/lib/utils";

export type StreamForm = { id: string; name: string; description: string; accentColor: string; icon: string; sortOrder: number; active: boolean };

const SWATCHES = ["#4F7CFF", "#FF8A3D", "#F5B700", "#2BB673", "#8C6CF0", "#E0528A", "#14B8A6", "#EF4444", "#0EA5E9", "#64748B"];

/** Add or edit a stream in a side drawer. */
export function StreamDrawer({ stream, nextOrder }: { stream?: StreamForm; nextOrder: number }) {
  const editing = Boolean(stream);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [v, setV] = useState<StreamForm>(stream ?? { id: "", name: "", description: "", accentColor: SWATCHES[(nextOrder - 1) % SWATCHES.length], icon: "book", sortOrder: nextOrder, active: true });
  const set = <K extends keyof StreamForm>(k: K, val: StreamForm[K]) => setV((x) => ({ ...x, [k]: val }));

  return (
    <Drawer direction="right" open={open} onOpenChange={(o) => { setOpen(o); if (o && stream) setV(stream); }}>
      <DrawerTrigger asChild>
        {editing ? <Button variant="outline" size="sm"><Pencil /> Edit</Button> : <Button><Plus /> Add stream</Button>}
      </DrawerTrigger>
      <DrawerContent>
        <form
          className="flex h-full flex-col overflow-y-auto"
          action={async (fd) => {
            setBusy(true);
            try {
              await saveStream(fd);
              toast.success(editing ? "Stream updated" : "Stream added");
              setOpen(false);
            } catch (e) {
              toast.error(e instanceof Error ? e.message : "Couldn't save");
            } finally { setBusy(false); }
          }}
        >
          <DrawerHeader>
            <DrawerTitle>{editing ? `Edit ${stream!.name}` : "Add a stream"}</DrawerTitle>
            <DrawerDescription>Learners pick a stream on their first launch; passages are written per stream.</DrawerDescription>
          </DrawerHeader>

          <div className="space-y-4 px-5">
            <div className="flex items-center gap-3 rounded-xl border bg-muted/40 p-3">
              <StreamIcon icon={v.icon} color={v.accentColor} />
              <div className="min-w-0">
                <div className="truncate font-medium">{v.name || "Stream name"}</div>
                <div className="truncate text-xs text-muted-foreground">{v.description || "Short description"}</div>
              </div>
            </div>

            {editing && <input type="hidden" name="originalId" value={stream!.id} />}
            <div>
              <Label>ID {editing && "(can't change)"}</Label>
              <Input name="id" value={v.id} onChange={(e) => set("id", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} placeholder="e.g. chem" required readOnly={editing} className={cn(editing && "opacity-60")} />
            </div>
            <div><Label>Name</Label><Input name="name" value={v.name} onChange={(e) => set("name", e.target.value)} placeholder="Chemical Engineering" required /></div>
            <div><Label>Description</Label><Textarea name="description" value={v.description} onChange={(e) => set("description", e.target.value)} rows={2} placeholder="Shown under the name in the app" /></div>

            <div>
              <Label>Colour</Label>
              <div className="flex flex-wrap items-center gap-2">
                {SWATCHES.map((c) => (
                  <button type="button" key={c} onClick={() => set("accentColor", c)} aria-label={c}
                    className={cn("size-7 rounded-full ring-offset-2 ring-offset-background transition", v.accentColor.toUpperCase() === c && "ring-2 ring-foreground")} style={{ background: c }} />
                ))}
                <input type="color" value={v.accentColor} onChange={(e) => set("accentColor", e.target.value.toUpperCase())} className="size-8 cursor-pointer rounded-md border bg-transparent" aria-label="Custom colour" />
                <input type="hidden" name="accentColor" value={v.accentColor} />
              </div>
            </div>

            <div>
              <Label>Icon</Label>
              <div className="grid grid-cols-8 gap-1.5">
                {Object.entries(STREAM_ICON_COMPONENTS).map(([key, Icon]) => (
                  <button type="button" key={key} onClick={() => set("icon", key)} title={key}
                    className={cn("flex aspect-square items-center justify-center rounded-lg border transition hover:bg-accent", v.icon === key && "border-primary bg-primary/10 text-primary")}>
                    <Icon className="size-4" />
                  </button>
                ))}
              </div>
              <input type="hidden" name="icon" value={v.icon} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div><Label>Order</Label><Input name="sortOrder" type="number" min={0} value={v.sortOrder} onChange={(e) => set("sortOrder", Number(e.target.value))} /></div>
              <label className="flex cursor-pointer items-end gap-2 pb-2 text-sm">
                <input type="checkbox" name="active" checked={v.active} onChange={(e) => set("active", e.target.checked)} className="size-4 accent-[var(--primary)]" />
                Show in the app
              </label>
            </div>
          </div>

          <DrawerFooter>
            <Button disabled={busy}>{busy && <Loader2 className="animate-spin" />} {editing ? "Save changes" : "Add stream"}</Button>
            {editing && (
              <Button type="button" variant="ghost" className="text-destructive hover:text-destructive" disabled={busy}
                onClick={async () => {
                  if (!confirm(`Delete "${stream!.name}"? This can't be undone.`)) return;
                  try { await deleteStream(stream!.id); toast.success("Stream deleted"); setOpen(false); }
                  catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't delete"); }
                }}>
                <Trash2 /> Delete stream
              </Button>
            )}
            <DrawerClose asChild><Button type="button" variant="outline">Cancel</Button></DrawerClose>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
