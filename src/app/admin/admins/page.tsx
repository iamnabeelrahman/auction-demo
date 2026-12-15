"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { KeyRound, MoreHorizontal, Plus, Power, Search, ShieldCheck, UserCog, Users, X } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { useCurrentActor, hasPermission } from "@/hooks/useSession";
import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { MetricCard, Panel } from "@/components/dashboards/widgets";
import { Avatar } from "@/components/shared/avatar";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Field, FieldError, FieldHint } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription, ConfirmDialog } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { formatDate, formatDateTimeShort, cn } from "@/lib/utils";
import type { StaffMember } from "@/types";

const schema = z.object({
  name: z.string().min(2, "Enter the full name"),
  email: z.string().email("Enter a valid work email"),
  phone: z.string().regex(/^(\+91[\s-]?)?[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"),
  roleId: z.string().min(1, "Choose a role"),
});
type Form = z.infer<typeof schema>;

const LEGACY_ROLE: Record<string, StaffMember["role"]> = { "role-super-admin": "super_admin", "role-auction-manager": "auction_manager" };

export default function AdminManagementPage() {
  const actor = useCurrentActor();
  const staff = useAppStore((s) => s.staff);
  const roles = useAppStore((s) => s.roles);
  const addStaff = useAppStore((s) => s.addStaff);
  const setStaffStatus = useAppStore((s) => s.setStaffStatus);
  const assignStaffRole = useAppStore((s) => s.assignStaffRole);

  const [query, setQuery] = React.useState("");
  const [roleFilter, setRoleFilter] = React.useState("all");
  const [addOpen, setAddOpen] = React.useState(false);
  const [suspend, setSuspend] = React.useState<StaffMember | null>(null);
  const canManage = hasPermission(actor, "admins.manage");

  const roleName = (roleId: string, fallback: StaffMember["role"]) => roles.find((r) => r.id === roleId)?.name ?? fallback.replace("_", " ");
  const roleColor = (name: string) => name === "Super Admin" ? "gold" : name === "Admin" ? "info" : name === "Auction Manager" ? "muted" : name === "Finance Officer" ? "success" : "outline";

  const filtered = staff.filter((s) => {
    const rn = roleName(s.roleId, s.role);
    if (roleFilter !== "all" && rn !== roleFilter) return false;
    if (query.trim() && !`${s.name} ${s.email} ${rn}`.toLowerCase().includes(query.trim().toLowerCase())) return false;
    return true;
  });

  const form = useForm<Form>({ resolver: zodResolver(schema), defaultValues: { name: "", email: "", phone: "", roleId: "role-admin" } });

  const onAdd = (v: Form) => {
    const role = roles.find((r) => r.id === v.roleId);
    const mapped = LEGACY_ROLE[v.roleId] ?? "admin";
    const res = addStaff({ name: v.name, email: v.email, phone: v.phone, roleId: v.roleId, role: mapped });
    if (res.ok) {
      if (role && role.id !== "role-admin" && role.id !== "role-super-admin" && role.id !== "role-auction-manager" && res.id) {
        void assignStaffRole(res.id, role.id);
      }
      toast.success(res.message, { description: `Role: ${role?.name ?? "Admin"}. Sign-in is simulated for this prototype.` });
      setAddOpen(false);
      form.reset();
    } else toast.error(res.message);
  };

  const activeCount = staff.filter((s) => s.status === "active").length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="People"
        title="Admin management"
        description="Staff accounts who operate the platform. Roles determine which modules and actions are available."
        actions={canManage ? <Button variant="gold" size="sm" onClick={() => setAddOpen(true)}><Plus /> Add admin</Button> : <Badge variant="outline">View only</Badge>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Staff accounts" value={String(staff.length)} icon={Users} accent="gold" hint="across all roles" />
        <MetricCard label="Active" value={String(activeCount)} icon={ShieldCheck} accent="green" hint="can sign in" />
        <MetricCard label="Super admins" value={String(staff.filter((s) => roleName(s.roleId, s.role) === "Super Admin").length)} icon={KeyRound} accent="ink" hint="full access" />
        <MetricCard label="Roles defined" value={String(roles.length)} icon={UserCog} accent="ink" hint="incl. custom roles" />
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search staff by name, email or role…" className="pl-9" aria-label="Search staff" />
          {query && <button onClick={() => setQuery("")} className="absolute top-1/2 right-2.5 -translate-y-1/2 text-ink-400 hover:text-ink-700 cursor-pointer" aria-label="Clear search"><X className="size-4" /></button>}
        </div>
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="sm:w-[190px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All roles</SelectItem>
            {roles.map((r) => <SelectItem key={r.id} value={r.name}>{r.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.length === 0 && <div className="md:col-span-2 xl:col-span-3"><EmptyState icon={<UserCog />} title="No staff match" description="Try another search or role." /></div>}
        {filtered.map((s) => {
          const rn = roleName(s.roleId, s.role);
          const role = roles.find((r) => r.id === s.roleId);
          return (
            <article key={s.id} className={cn("rounded-lg border bg-card p-5 shadow-xs", s.status === "inactive" ? "border-border opacity-80" : "border-border")}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Avatar name={s.name} hue={s.hue} size="lg" />
                  <div className="min-w-0">
                    <p className="truncate font-display text-[17px] font-semibold text-ink-900">{s.name}</p>
                    <p className="truncate text-[12px] text-ink-500">{s.email}</p>
                  </div>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild><Button size="icon-sm" variant="ghost" aria-label={`Actions for ${s.name}`} disabled={!canManage}><MoreHorizontal className="size-4" /></Button></DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-60">
                    <DropdownMenuLabel>Assign role</DropdownMenuLabel>
                    {roles.map((r) => (
                      <DropdownMenuItem key={r.id} disabled={r.id === s.roleId} onClick={() => { const res = assignStaffRole(s.id, r.id); if (res.ok) toast.success(res.message); else toast.error(res.message); }}>
                        {r.id === s.roleId ? <span className="text-gold-700">●</span> : <span className="text-ink-300">○</span>} {r.name}
                      </DropdownMenuItem>
                    ))}
                    <DropdownMenuSeparator />
                    {s.status === "active"
                      ? <DropdownMenuItem variant="destructive" onClick={() => setSuspend(s)} disabled={s.id === actor.id}><Power /> Deactivate account</DropdownMenuItem>
                      : <DropdownMenuItem onClick={() => { const res = setStaffStatus(s.id, "active"); if (res.ok) toast.success(res.message); }}><Power /> Reactivate account</DropdownMenuItem>}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-1.5">
                <Badge variant={roleColor(rn) as "gold" | "info" | "muted" | "success" | "outline"}>{rn}</Badge>
                <StatusBadge status={s.status} />
                {s.id === actor.id && <Badge variant="outline">You</Badge>}
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-border/70 pt-3.5 text-[12px]">
                <div><dt className="text-ink-400">Joined</dt><dd className="mt-0.5 font-medium text-ink-800">{formatDate(s.joinedAt)}</dd></div>
                <div><dt className="text-ink-400">Last login</dt><dd className="mt-0.5 font-medium text-ink-800">{formatDateTimeShort(s.lastLoginAt)}</dd></div>
                <div><dt className="text-ink-400">Phone</dt><dd className="mt-0.5 font-medium text-ink-800">{s.phone}</dd></div>
                <div><dt className="text-ink-400">Permissions</dt><dd className="tnum mt-0.5 font-medium text-ink-800">{role?.permissions.length ?? "All"} of {roles.find((r) => r.id === "role-super-admin")?.permissions.length ?? 28}</dd></div>
              </dl>
            </article>
          );
        })}
      </div>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add a staff account</DialogTitle>
            <DialogDescription>Create an admin, manager or finance account. Permissions come from the assigned role.</DialogDescription>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(onAdd)} noValidate>
            <DialogBody className="space-y-4">
              <Field><Label htmlFor="st-name">Full name</Label><Input id="st-name" aria-invalid={!!form.formState.errors.name} {...form.register("name")} /><FieldError>{form.formState.errors.name?.message}</FieldError></Field>
              <Field><Label htmlFor="st-email">Work email</Label><Input id="st-email" type="email" placeholder="name@auctiondemo.com" aria-invalid={!!form.formState.errors.email} {...form.register("email")} /><FieldError>{form.formState.errors.email?.message}</FieldError></Field>
              <Field><Label htmlFor="st-phone">Phone</Label><Input id="st-phone" aria-invalid={!!form.formState.errors.phone} {...form.register("phone")} /><FieldError>{form.formState.errors.phone?.message}</FieldError></Field>
              <Field>
                <Label>Role</Label>
                <Select value={form.watch("roleId")} onValueChange={(v) => form.setValue("roleId", v, { shouldValidate: true })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{roles.map((r) => <SelectItem key={r.id} value={r.id}>{r.name} · {r.permissions.length} permissions</SelectItem>)}</SelectContent>
                </Select>
                <FieldError>{form.formState.errors.roleId?.message}</FieldError>
                <FieldHint>{roles.find((r) => r.id === form.watch("roleId"))?.description}</FieldHint>
              </Field>
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
              <Button type="submit" variant="gold">Create account</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!suspend}
        onOpenChange={(o) => { if (!o) setSuspend(null); }}
        title={`Deactivate ${suspend?.name}?`}
        description="They will be signed out and unable to access the admin console until reactivated."
        confirmLabel="Deactivate"
        destructive
        onConfirm={() => { if (suspend) { const r = setStaffStatus(suspend.id, "inactive"); if (r.ok) toast.success(r.message); else toast.error(r.message); setSuspend(null); } }}
      />
    </div>
  );
}
