"use client";

import * as React from "react";
import { Ban, CheckCircle2, Download, MoreHorizontal, PencilLine, Plus, Search, ShieldCheck, UserCheck, Users, X } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { useCurrency } from "@/hooks/useData";
import { useCurrentActor, hasPermission } from "@/hooks/useSession";
import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { FilterChips, MetricCard, Panel, Pager, downloadCsv, usePaged } from "@/components/dashboards/widgets";
import { Avatar } from "@/components/shared/avatar";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Field, FieldError } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription, ConfirmDialog } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { formatDate, formatMoney, cn, formatDateTimeShort } from "@/lib/utils";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { User } from "@/types";

const addSchema = z.object({
  name: z.string().min(2, "Enter the full name"),
  email: z.string().email("Enter a valid email"),
  phone: z.string().regex(/^(\+91[\s-]?)?[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"),
  city: z.string().min(2, "Enter a city"),
  state: z.string().min(2, "Enter a state"),
});
type AddForm = z.infer<typeof addSchema>;

export default function AdminUsersPage() {
  const actor = useCurrentActor();
  const canAdd = hasPermission(actor, "users.edit");
  const users = useAppStore((s) => s.users);
  const bids = useAppStore((s) => s.bids);
  const orders = useAppStore((s) => s.orders);
  const addUser = useAppStore((s) => s.addUser);
  const setUserStatus = useAppStore((s) => s.setUserStatus);
  const updateUser = useAppStore((s) => s.updateUser);
  const currency = useCurrency();

  const [status, setStatus] = React.useState<"all" | "active" | "pending" | "suspended">("all");
  const [kyc, setKyc] = React.useState<"all" | "verified" | "unverified">("all");
  const [query, setQuery] = React.useState("");
  const [view, setView] = React.useState<User | null>(null);
  const [edit, setEdit] = React.useState<User | null>(null);
  const [toggle, setToggle] = React.useState<User | null>(null);
  const [addOpen, setAddOpen] = React.useState(false);

  const filtered = React.useMemo(() => {
    return users.filter((u) => {
      if (status !== "all" && u.status !== status) return false;
      if (kyc !== "all" && (kyc === "verified" ? !u.kycVerified : u.kycVerified)) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        if (!`${u.name} ${u.email} ${u.city} ${u.id}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [users, status, kyc, query]);

  const paged = usePaged(filtered, 9);

  const statFor = (u: User) => {
    const ub = bids.filter((b) => b.bidderId === u.id);
    const uo = orders.filter((o) => o.buyerId === u.id);
    return { bids: ub.length, spent: uo.reduce((s, o) => s + o.amount, 0), won: uo.length, lastActive: ub.length ? ub.map((b) => b.placedAt).sort().at(-1)! : u.joinedAt };
  };

  const counts = {
    all: users.length, active: users.filter((u) => u.status === "active").length,
    pending: users.filter((u) => u.status === "pending").length, suspended: users.filter((u) => u.status === "suspended").length,
  };

  const exportCsv = () => {
    downloadCsv("darbar-users.csv", [
      ["ID", "Name", "Email", "Phone", "City", "State", "Status", "KYC", "Joined", "Bids", "Won", "Total spent (INR)"],
      ...filtered.map((u) => { const s = statFor(u); return [u.id, u.name, u.email, u.phone, u.city, u.state, u.status, u.kycVerified ? "Verified" : "Pending", u.joinedAt, s.bids, s.won, s.spent]; }),
    ]);
    toast.success("Users exported", { description: `${filtered.length} rows saved to your downloads.` });
  };

  const addForm = useForm<AddForm>({ resolver: zodResolver(addSchema), defaultValues: { name: "", email: "", phone: "", city: "", state: "" } });
  const onAdd = (v: AddForm) => {
    const res = addUser(v);
    if (res.ok) { toast.success(res.message, { description: "The bidder can now sign in with the demo password." }); setAddOpen(false); addForm.reset(); }
    else toast.error(res.message);
  };

  const editForm = useForm<{ name: string; email: string; phone: string; city: string; state: string }>({ defaultValues: { name: "", email: "", phone: "", city: "", state: "" } });
  React.useEffect(() => {
    if (edit) editForm.reset({ name: edit.name, email: edit.email, phone: edit.phone, city: edit.city, state: edit.state });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [edit?.id]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="People"
        title="User management"
        description="Search, inspect and manage registered bidders. KYC status and account standing are shown for every user."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={exportCsv}><Download /> Export CSV</Button>
            {canAdd && <Button variant="gold" size="sm" onClick={() => setAddOpen(true)}><Plus /> Add user</Button>}
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total users" value={String(users.length)} icon={Users} accent="gold" hint="registered bidders" />
        <MetricCard label="Active" value={String(counts.active)} icon={UserCheck} accent="green" hint={`${Math.round((counts.active / Math.max(1, users.length)) * 100)}% of base`} />
        <MetricCard label="KYC verified" value={String(users.filter((u) => u.kycVerified).length)} icon={ShieldCheck} accent="ink" hint="identity checked" />
        <MetricCard label="Suspended" value={String(counts.suspended)} icon={Ban} accent={counts.suspended ? "red" : "green"} hint="cannot bid" />
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 lg:flex-row lg:items-center">
        <FilterChips value={status} onChange={setStatus} options={[
          { value: "all", label: "All", count: counts.all }, { value: "active", label: "Active", count: counts.active },
          { value: "pending", label: "Pending", count: counts.pending }, { value: "suspended", label: "Suspended", count: counts.suspended },
        ]} />
        <div className="relative flex-1 lg:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, email, city…" className="pl-9" aria-label="Search users" />
          {query && <button onClick={() => setQuery("")} className="absolute top-1/2 right-2.5 -translate-y-1/2 text-ink-400 hover:text-ink-700 cursor-pointer" aria-label="Clear search"><X className="size-4" /></button>}
        </div>
        <Select value={kyc} onValueChange={(v) => setKyc(v as typeof kyc)}>
          <SelectTrigger className="lg:w-[170px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All KYC statuses</SelectItem>
            <SelectItem value="verified">KYC verified</SelectItem>
            <SelectItem value="unverified">KYC pending</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Panel padded={false}>
        {filtered.length === 0 ? (
          <div className="p-5"><EmptyState compact icon={<Users />} title="No users match" description="Try a different search term or filter." /></div>
        ) : (
          <>
            <div className="overflow-x-auto scroll-thin">
              <table className="w-full min-w-[900px] text-sm">
                <thead>
                  <tr className="border-b border-border/70 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">
                    <th className="px-5 py-3">User</th>
                    <th className="px-3 py-3">Location</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">KYC</th>
                    <th className="px-3 py-3 text-right">Bids</th>
                    <th className="px-3 py-3 text-right">Total spent</th>
                    <th className="px-3 py-3">Joined</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.slice.map((u) => {
                    const s = statFor(u);
                    return (
                      <tr key={u.id} className="border-b border-border/60 last:border-0 hover:bg-paper-50">
                        <td className="px-5 py-3">
                          <button onClick={() => setView(u)} className="flex items-center gap-3 text-left cursor-pointer">
                            <Avatar name={u.name} hue={u.hue} size="sm" />
                            <span className="min-w-0">
                              <span className="block max-w-[190px] truncate text-[13px] font-semibold text-ink-900 hover:text-gold-800">{u.name}</span>
                              <span className="block max-w-[200px] truncate text-[11.5px] text-ink-400">{u.email}</span>
                            </span>
                          </button>
                        </td>
                        <td className="px-3 py-3 text-[12.5px] text-ink-600">{u.city}, {u.state}</td>
                        <td className="px-3 py-3"><StatusBadge status={u.status} /></td>
                        <td className="px-3 py-3"><Badge variant={u.kycVerified ? "success" : "muted"}>{u.kycVerified ? "Verified" : "Pending"}</Badge></td>
                        <td className="tnum px-3 py-3 text-right text-ink-800">{s.bids}</td>
                        <td className="tnum px-3 py-3 text-right font-semibold text-ink-900">{formatMoney(s.spent, currency, { compact: true })}</td>
                        <td className="px-3 py-3 text-[12.5px] text-ink-500">{formatDate(u.joinedAt)}</td>
                        <td className="px-5 py-3 text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild><Button size="icon-sm" variant="ghost" aria-label={`Actions for ${u.name}`}><MoreHorizontal className="size-4" /></Button></DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-52">
                              <DropdownMenuItem onClick={() => setView(u)}><Search /> View profile</DropdownMenuItem>
                              <DropdownMenuItem onClick={() => setEdit(u)}><PencilLine /> Edit details</DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => {
                                  const res = updateUser(u.id, { kycVerified: !u.kycVerified });
                                  if (res.ok) toast.success(u.kycVerified ? `KYC marked pending for ${u.name}` : `KYC verified for ${u.name}`);
                                }}
                              >
                                <ShieldCheck /> {u.kycVerified ? "Revoke KYC" : "Mark KYC verified"}
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              {u.status === "suspended"
                                ? <DropdownMenuItem onClick={() => { const r = setUserStatus(u.id, "active"); if (r.ok) toast.success(r.message); }}><CheckCircle2 /> Reactivate account</DropdownMenuItem>
                                : <DropdownMenuItem variant="destructive" onClick={() => setToggle(u)}><Ban /> Suspend account</DropdownMenuItem>}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pager page={paged.page} pageCount={paged.pageCount} total={paged.total} pageSize={paged.pageSize} onPage={paged.setPage} unit="users" />
          </>
        )}
      </Panel>

      {/* View user */}
      <Dialog open={!!view} onOpenChange={(o) => { if (!o) setView(null); }}>
        <DialogContent className="max-w-lg">
          {view && (() => {
            const s = statFor(view);
            return (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-3"><Avatar name={view.name} hue={view.hue} size="md" /> {view.name}</DialogTitle>
                  <DialogDescription>{view.email} · {view.phone}</DialogDescription>
                </DialogHeader>
                <DialogBody className="space-y-5">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-lg border border-border bg-paper-50 p-3"><p className="label-caps">Bids</p><p className="tnum mt-1 font-display text-xl font-semibold text-ink-900">{s.bids}</p></div>
                    <div className="rounded-lg border border-border bg-paper-50 p-3"><p className="label-caps">Lots won</p><p className="tnum mt-1 font-display text-xl font-semibold text-ink-900">{s.won}</p></div>
                    <div className="rounded-lg border border-border bg-paper-50 p-3"><p className="label-caps">Spent</p><p className="tnum mt-1 font-display text-xl font-semibold text-ink-900">{formatMoney(s.spent, currency, { compact: true })}</p></div>
                    <div className="rounded-lg border border-border bg-paper-50 p-3"><p className="label-caps">Status</p><p className="mt-1.5"><StatusBadge status={view.status} /></p></div>
                  </div>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-[13px]">
                    <div><dt className="label-caps">User ID</dt><dd className="mt-1 font-mono text-[12px] font-semibold text-ink-900">{view.id.toUpperCase()}</dd></div>
                    <div><dt className="label-caps">Joined</dt><dd className="mt-1 font-medium text-ink-900">{formatDate(view.joinedAt)}</dd></div>
                    <div><dt className="label-caps">Location</dt><dd className="mt-1 font-medium text-ink-900">{view.city}, {view.state}</dd></div>
                    <div><dt className="label-caps">KYC</dt><dd className="mt-1"><Badge variant={view.kycVerified ? "success" : "muted"}>{view.kycVerified ? "Verified" : "Pending"}</Badge></dd></div>
                    <div><dt className="label-caps">Last activity</dt><dd className="mt-1 font-medium text-ink-900">{formatDateTimeShort(s.lastActive)}</dd></div>
                    <div><dt className="label-caps">Delivery address</dt><dd className="mt-1 text-ink-700">{view.address ?? "Not provided"}</dd></div>
                  </dl>
                </DialogBody>
                <DialogFooter>
                  <Button variant="outline" onClick={() => { setEdit(view); setView(null); }}><PencilLine /> Edit</Button>
                  <Button onClick={() => setView(null)}>Close</Button>
                </DialogFooter>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* Edit user */}
      <Dialog open={!!edit} onOpenChange={(o) => { if (!o) setEdit(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit user</DialogTitle>
            <DialogDescription>Update contact details for {edit?.name}.</DialogDescription>
          </DialogHeader>
          <form onSubmit={editForm.handleSubmit((v) => { if (edit) { const r = updateUser(edit.id, v); if (r.ok) { toast.success("User updated"); setEdit(null); } else toast.error(r.message); } })}>
            <DialogBody className="grid gap-4 sm:grid-cols-2">
              <Field className="sm:col-span-2"><Label>Full name</Label><Input {...editForm.register("name", { required: true, minLength: 2 })} /></Field>
              <Field className="sm:col-span-2"><Label>Email</Label><Input type="email" {...editForm.register("email", { required: true })} /></Field>
              <Field><Label>Phone</Label><Input {...editForm.register("phone", { required: true })} /></Field>
              <Field><Label>City</Label><Input {...editForm.register("city", { required: true })} /></Field>
              <Field className="sm:col-span-2"><Label>State</Label><Input {...editForm.register("state", { required: true })} /></Field>
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEdit(null)}>Cancel</Button>
              <Button type="submit">Save changes</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Suspend confirm */}
      <ConfirmDialog
        open={!!toggle}
        onOpenChange={(o) => { if (!o) setToggle(null); }}
        title={`Suspend ${toggle?.name}?`}
        description="A suspended bidder cannot place bids or complete checkout until reactivated. Their bid history is preserved."
        confirmLabel="Suspend account"
        destructive
        onConfirm={() => { if (toggle) { const r = setUserStatus(toggle.id, "suspended"); if (r.ok) toast.success(r.message); else toast.error(r.message); setToggle(null); } }}
      />

      {/* Add user */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add a user</DialogTitle>
            <DialogDescription>Register a new bidder manually. They&apos;ll receive onboarding instructions by email.</DialogDescription>
          </DialogHeader>
          <form onSubmit={addForm.handleSubmit(onAdd)} noValidate>
            <DialogBody className="grid gap-4 sm:grid-cols-2">
              <Field className="sm:col-span-2"><Label htmlFor="au-name">Full name</Label><Input id="au-name" aria-invalid={!!addForm.formState.errors.name} {...addForm.register("name")} /><FieldError>{addForm.formState.errors.name?.message}</FieldError></Field>
              <Field className="sm:col-span-2"><Label htmlFor="au-email">Email</Label><Input id="au-email" type="email" aria-invalid={!!addForm.formState.errors.email} {...addForm.register("email")} /><FieldError>{addForm.formState.errors.email?.message}</FieldError></Field>
              <Field><Label htmlFor="au-phone">Phone</Label><Input id="au-phone" aria-invalid={!!addForm.formState.errors.phone} {...addForm.register("phone")} /><FieldError>{addForm.formState.errors.phone?.message}</FieldError></Field>
              <Field><Label htmlFor="au-city">City</Label><Input id="au-city" aria-invalid={!!addForm.formState.errors.city} {...addForm.register("city")} /><FieldError>{addForm.formState.errors.city?.message}</FieldError></Field>
              <Field className="sm:col-span-2"><Label htmlFor="au-state">State</Label><Input id="au-state" aria-invalid={!!addForm.formState.errors.state} {...addForm.register("state")} /><FieldError>{addForm.formState.errors.state?.message}</FieldError></Field>
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
              <Button type="submit" variant="gold">Add user</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
