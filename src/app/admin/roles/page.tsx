"use client";

import * as React from "react";
import { Check, Info, Lock, Plus, RotateCcw, Save, ShieldCheck, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { useCurrentActor, hasPermission } from "@/hooks/useSession";
import { PageHeader } from "@/components/shared/page-header";
import { Panel } from "@/components/dashboards/widgets";
import { PERMISSION_GROUPS, PERMISSIONS } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Textarea, Label, Field, FieldError } from "@/components/ui/input";
import { Badge as UiBadge } from "@/components/ui/badge";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription, ConfirmDialog } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/misc";
import { cn } from "@/lib/utils";
import type { RoleDef } from "@/types";

export default function RolesPermissionsPage() {
  const actor = useCurrentActor();
  const roles = useAppStore((s) => s.roles);
  const staff = useAppStore((s) => s.staff);
  const saveRole = useAppStore((s) => s.saveRole);
  const deleteRole = useAppStore((s) => s.deleteRole);
  const togglePerm = useAppStore((s) => s.toggleRolePermission);
  const canEdit = hasPermission(actor, "roles.manage");

  const [selectedId, setSelectedId] = React.useState<string>("role-admin");
  const selected = roles.find((r) => r.id === selectedId) ?? roles[0];
  const isSuper = selected?.id === "role-super-admin";
  const editable = canEdit && !isSuper;

  const [createOpen, setCreateOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<RoleDef | null>(null);
  const [deleting, setDeleting] = React.useState<RoleDef | null>(null);
  const [name, setName] = React.useState("");
  const [desc, setDesc] = React.useState("");
  const [err, setErr] = React.useState<{ name?: string; desc?: string }>({});
  const [draft, setDraft] = React.useState<string[]>([]);
  const [dirty, setDirty] = React.useState(false);

  React.useEffect(() => { setDraft(selected?.permissions ?? []); setDirty(false); }, [selected?.id, selected?.permissions]);

  const toggleDraft = (key: string) => {
    if (!editable) return;
    setDraft((d) => (d.includes(key) ? d.filter((p) => p !== key) : [...d, key]));
    setDirty(true);
  };

  const toggleGroup = (groupId: string, on: boolean) => {
    if (!editable) return;
    const keys = PERMISSIONS.filter((p) => p.group === groupId).map((p) => p.key);
    setDraft((d) => (on ? Array.from(new Set([...d, ...keys])) : d.filter((p) => !keys.includes(p))));
    setDirty(true);
  };

  const saveChanges = () => {
    if (!selected) return;
    const res = saveRole({ id: selected.id, name: selected.name, description: selected.description, permissions: draft });
    if (res.ok) { toast.success(res.message, { description: `${draft.length} of ${PERMISSIONS.length} permissions enabled.` }); setDirty(false); }
    else toast.error(res.message);
  };

  const resetDraft = () => { setDraft(selected?.permissions ?? []); setDirty(false); toast.info(`Reverted unsaved changes to ${selected?.name}`); };

  const openCreate = () => { setEditing(null); setName(""); setDesc(""); setErr({}); setCreateOpen(true); };
  const openEdit = (r: RoleDef) => { setEditing(r); setName(r.name); setDesc(r.description); setErr({}); setCreateOpen(true); };

  const submitRole = () => {
    const e: typeof err = {};
    if (name.trim().length < 3) e.name = "Role name must be at least 3 characters";
    if (roles.some((r) => r.name.toLowerCase() === name.trim().toLowerCase() && r.id !== editing?.id)) e.name = "A role with this name already exists";
    if (desc.trim().length < 10) e.desc = "Describe what this role can do (at least 10 characters)";
    setErr(e);
    if (Object.keys(e).length) return;
    const res = saveRole({ ...(editing ? { id: editing.id, permissions: editing.permissions } : { permissions: ["auctions.view", "bids.view"] }), name: name.trim(), description: desc.trim() });
    if (res.ok) { toast.success(res.message); setCreateOpen(false); if (res.id) setSelectedId(res.id); }
    else toast.error(res.message);
  };

  const countHolders = (roleId: string) => staff.filter((s) => s.roleId === roleId).length;

  if (!selected) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Access control"
        title="Roles & permissions"
        description="Fine-grained control over what each staff role can see and do. Toggle permissions per group, then save to apply."
        actions={<Button variant="gold" size="sm" onClick={openCreate} disabled={!canEdit}><Plus /> New role</Button>}
      />

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Role list */}
        <div className="space-y-3 xl:col-span-4">
          {roles.map((r) => {
            const active = r.id === selected.id;
            return (
              <button key={r.id} onClick={() => setSelectedId(r.id)} className={cn("w-full rounded-lg border p-4 text-left transition-all cursor-pointer", active ? "border-gold-400 bg-gold-50/60 shadow-sm" : "border-border bg-card hover:border-gold-300")} aria-pressed={active}>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display text-[16px] font-semibold text-ink-900">{r.name}</p>
                  <div className="flex items-center gap-1.5">
                    {r.system ? <Badge variant="outline"><Lock className="size-2.5" /> System</Badge> : <Badge variant="gold">Custom</Badge>}
                  </div>
                </div>
                <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-ink-500">{r.description}</p>
                <div className="mt-3 flex items-center gap-3 text-[11.5px] text-ink-500">
                  <span className="inline-flex items-center gap-1"><Users className="size-3.5" /> {countHolders(r.id)} staff</span>
                  <span className="inline-flex items-center gap-1"><ShieldCheck className="size-3.5" /> {r.permissions.length}/{PERMISSIONS.length} permissions</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Permission matrix */}
        <div className="xl:col-span-8">
          <Panel
            padded={false}
            title={`${selected.name} — permissions`}
            description={selected.description}
            action={
              <div className="flex items-center gap-1.5">
                {!selected.system && canEdit && <Button variant="ghost" size="sm" onClick={() => openEdit(selected)}>Edit</Button>}
                {!selected.system && canEdit && <Button variant="ghost" size="sm" className="text-[#a3241c]" onClick={() => setDeleting(selected)}><Trash2 className="size-3.5" /></Button>}
              </div>
            }
          >
            {isSuper && (
              <div className="flex items-start gap-2.5 border-b border-gold-200 bg-gold-50 px-5 py-3 text-[12.5px] text-gold-900">
                <Lock className="mt-0.5 size-4 shrink-0" />
                <span>The Super Admin role always has full access and cannot be restricted. Use the other roles to apply least-privilege access.</span>
              </div>
            )}
            {!canEdit && !isSuper && (
              <div className="flex items-start gap-2.5 border-b border-border bg-paper-50 px-5 py-3 text-[12.5px] text-ink-600">
                <Info className="mt-0.5 size-4 shrink-0" />
                <span>Your role is view-only for access control. Sign in as the Super Admin to change permissions.</span>
              </div>
            )}
            <div className="divide-y divide-border/70">
              {PERMISSION_GROUPS.map((g) => {
                const perms = PERMISSIONS.filter((p) => p.group === g.id);
                const enabled = perms.filter((p) => draft.includes(p.key)).length;
                const allOn = enabled === perms.length;
                return (
                  <div key={g.id} className="px-5 py-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <h3 className="font-display text-[16px] font-semibold text-ink-900">{g.label}</h3>
                        <span className="tnum rounded-full bg-paper-200 px-2 py-0.5 text-[11px] font-semibold text-ink-600">{enabled}/{perms.length}</span>
                      </div>
                      <label className={cn("flex items-center gap-2 text-[11.5px] font-medium", editable ? "text-ink-500 cursor-pointer" : "text-ink-300")}>
                        {allOn ? "All" : "None"}
                        <Switch checked={allOn} onCheckedChange={(v) => toggleGroup(g.id, v)} disabled={!editable} aria-label={`Toggle all ${g.label} permissions`} />
                      </label>
                    </div>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {perms.map((p) => {
                        const on = draft.includes(p.key);
                        return (
                          <button
                            key={p.key}
                            type="button"
                            disabled={!editable}
                            onClick={() => toggleDraft(p.key)}
                            aria-pressed={on}
                            className={cn(
                              "flex items-start gap-3 rounded-lg border px-3.5 py-3 text-left transition-colors",
                              on ? "border-gold-300 bg-gold-50/60" : "border-border bg-white",
                              editable ? "cursor-pointer hover:border-gold-300" : "cursor-default",
                            )}
                          >
                            <span className={cn("mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border", on ? "border-gold-600 bg-gold-600 text-white" : "border-ink-300 bg-white")}>
                              {on && <Check className="size-3" />}
                            </span>
                            <span className="min-w-0">
                              <span className="block text-[13px] font-semibold text-ink-900">{p.label}</span>
                              <span className="block text-[11.5px] leading-snug text-ink-500">{p.description}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
            {!isSuper && (
              <div className="flex flex-col items-center justify-between gap-3 border-t border-border/70 bg-paper-50/70 px-5 py-3.5 sm:flex-row">
                <p className="text-[12.5px] text-ink-500">
                  {dirty ? <span className="font-semibold text-gold-800">Unsaved changes — {draft.length} permissions selected</span> : `${draft.length} of ${PERMISSIONS.length} permissions enabled`}
                </p>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={resetDraft} disabled={!dirty || !editable}><RotateCcw className="size-3.5" /> Revert</Button>
                  <Button size="sm" variant="gold" onClick={saveChanges} disabled={!dirty || !editable}><Save className="size-3.5" /> Save permissions</Button>
                </div>
              </div>
            )}
          </Panel>
        </div>
      </div>

      {/* Create / edit role */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? `Edit ${editing.name}` : "Create a custom role"}</DialogTitle>
            <DialogDescription>Custom roles start with two read permissions; fine-tune them in the matrix after saving.</DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-4">
            <Field>
              <Label htmlFor="role-name">Role name</Label>
              <Input id="role-name" placeholder="e.g. Cataloguing Assistant" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!err.name} />
              <FieldError>{err.name}</FieldError>
            </Field>
            <Field>
              <Label htmlFor="role-desc">Description</Label>
              <Textarea id="role-desc" rows={3} placeholder="What is this role responsible for?" value={desc} onChange={(e) => setDesc(e.target.value)} aria-invalid={!!err.desc} />
              <FieldError>{err.desc}</FieldError>
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button variant="gold" onClick={submitRole}>{editing ? "Save role" : "Create role"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => { if (!o) setDeleting(null); }}
        title={`Delete role “${deleting?.name}”?`}
        description={`${countHolders(deleting?.id ?? "")} staff member(s) assigned to this role will be moved to Auction Manager.`}
        confirmLabel="Delete role"
        destructive
        onConfirm={() => {
          if (deleting) {
            const res = deleteRole(deleting.id);
            if (res.ok) { toast.success(res.message); setSelectedId("role-admin"); } else toast.error(res.message);
          }
          setDeleting(null);
        }}
      />
    </div>
  );
}
