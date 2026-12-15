"use client";

import * as React from "react";
import Link from "next/link";
import { BadgeCheck, Ban, Building2, CheckCircle2, Download, Mail, MapPin, MoreHorizontal, PencilLine, Phone, Search, Star, StarOff, X } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { useCurrency } from "@/hooks/useData";
import { useCurrentActor, hasPermission } from "@/hooks/useSession";
import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { FilterChips, MetricCard, Panel, Pager, downloadCsv, usePaged } from "@/components/dashboards/widgets";
import { Avatar } from "@/components/shared/avatar";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Label, Field, FieldError } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription, ConfirmDialog } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { formatDate, formatMoney, cn } from "@/lib/utils";
import type { Seller, VerificationStatus } from "@/types";

export default function AdminSellersPage() {
  const actor = useCurrentActor();
  const canApprove = hasPermission(actor, "sellers.approve");
  const canEdit = hasPermission(actor, "sellers.edit");
  const sellers = useAppStore((s) => s.sellers);
  const auctions = useAppStore((s) => s.auctions);
  const orders = useAppStore((s) => s.orders);
  const setVerification = useAppStore((s) => s.setSellerVerification);
  const updateSeller = useAppStore((s) => s.updateSeller);
  const currency = useCurrency();

  const [filter, setFilter] = React.useState<"all" | VerificationStatus>("all");
  const [query, setQuery] = React.useState("");
  const [view, setView] = React.useState<Seller | null>(null);
  const [review, setReview] = React.useState<{ seller: Seller; decision: VerificationStatus } | null>(null);
  const [note, setNote] = React.useState("");
  const [edit, setEdit] = React.useState<Seller | null>(null);
  const [editForm, setEditForm] = React.useState({ name: "", ownerName: "", email: "", phone: "", commissionRate: "8", specialisation: "" });
  const [editErr, setEditErr] = React.useState<Record<string, string>>({});

  const filtered = sellers.filter((s) => (filter === "all" || s.verification === filter) && (!query.trim() || `${s.name} ${s.ownerName} ${s.city} ${s.email}`.toLowerCase().includes(query.trim().toLowerCase())));
  const paged = usePaged(filtered, 8);

  const sellerStats = (s: Seller) => {
    const lots = auctions.filter((a) => a.sellerId === s.id);
    const sold = lots.filter((a) => a.status === "ended" && a.outcome === "sold");
    const gross = sold.reduce((n, a) => n + (a.winningBid ?? 0), 0);
    const ordersDone = orders.filter((o) => o.sellerId === s.id).length;
    return { lots: lots.length, live: lots.filter((a) => a.status === "live").length, sold: sold.length, gross, ordersDone };
  };

  const exportCsv = () => {
    downloadCsv("darbar-sellers.csv", [
      ["ID", "Business", "Owner", "Email", "Phone", "City", "State", "Specialisation", "Verification", "Commission %", "GSTIN", "Lots", "Sold", "Gross sales (INR)"],
      ...filtered.map((s) => { const st = sellerStats(s); return [s.id, s.name, s.ownerName, s.email, s.phone, s.city, s.state, s.specialisation, s.verification, s.commissionRate, s.gstin, st.lots, st.sold, st.gross]; }),
    ]);
    toast.success("Sellers exported", { description: `${filtered.length} rows saved.` });
  };

  const openEdit = (s: Seller) => { setEdit(s); setEditForm({ name: s.name, ownerName: s.ownerName, email: s.email, phone: s.phone, commissionRate: String(s.commissionRate), specialisation: s.specialisation }); setEditErr({}); };

  const saveEdit = () => {
    if (!edit) return;
    const e: Record<string, string> = {};
    if (editForm.name.trim().length < 2) e.name = "Business name is required";
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(editForm.email)) e.email = "Enter a valid email";
    const rate = Number(editForm.commissionRate);
    if (Number.isNaN(rate) || rate < 0 || rate > 30) e.rate = "Commission must be between 0% and 30%";
    setEditErr(e);
    if (Object.keys(e).length) return;
    const res = updateSeller(edit.id, { name: editForm.name.trim(), ownerName: editForm.ownerName.trim(), email: editForm.email.trim(), phone: editForm.phone.trim(), commissionRate: rate, specialisation: editForm.specialisation.trim() });
    if (res.ok) { toast.success(res.message); setEdit(null); } else toast.error(res.message);
  };

  const openReview = (seller: Seller, decision: VerificationStatus) => { setReview({ seller, decision }); setNote(decision === "verified" ? "KYC and bank details verified. Consignment agreement signed." : decision === "rejected" ? "GSTIN could not be validated. Please re-submit with a clear certificate." : "Additional ownership proof requested for the lead lot."); };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="People"
        title="Seller management"
        description="Review consignor applications, manage commission rates and monitor gallery performance."
        actions={<Button variant="outline" size="sm" onClick={exportCsv}><Download /> Export CSV</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total sellers" value={String(sellers.length)} icon={Building2} accent="gold" hint="consignors onboarded" />
        <MetricCard label="Verified" value={String(sellers.filter((s) => s.verification === "verified").length)} icon={BadgeCheck} accent="green" hint="able to list" />
        <MetricCard label="Pending review" value={String(sellers.filter((s) => s.verification === "pending").length)} icon={Building2} accent={sellers.some((s) => s.verification === "pending") ? "red" : "green"} hint="awaiting verification" />
        <MetricCard label="Gross consignment sales" value={formatMoney(sellers.reduce((n, s) => n + sellerStats(s).gross, 0), currency, { compact: true })} icon={Building2} accent="ink" hint="across all galleries" />
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 sm:flex-row sm:items-center">
        <FilterChips value={filter} onChange={setFilter} options={[
          { value: "all", label: "All", count: sellers.length },
          { value: "verified", label: "Verified", count: sellers.filter((s) => s.verification === "verified").length },
          { value: "pending", label: "Pending", count: sellers.filter((s) => s.verification === "pending").length },
          { value: "rejected", label: "Rejected", count: sellers.filter((s) => s.verification === "rejected").length },
        ]} />
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search galleries, owners, cities…" className="pl-9" aria-label="Search sellers" />
          {query && <button onClick={() => setQuery("")} className="absolute top-1/2 right-2.5 -translate-y-1/2 text-ink-400 hover:text-ink-700 cursor-pointer" aria-label="Clear search"><X className="size-4" /></button>}
        </div>
      </div>

      <Panel padded={false}>
        {filtered.length === 0 ? (
          <div className="p-5"><EmptyState compact icon={<Building2 />} title="No sellers match" description="Try a different search or filter." /></div>
        ) : (
          <>
            <div className="overflow-x-auto scroll-thin">
              <table className="w-full min-w-[920px] text-sm">
                <thead>
                  <tr className="border-b border-border/70 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">
                    <th className="px-5 py-3">Gallery</th>
                    <th className="px-3 py-3">Specialisation</th>
                    <th className="px-3 py-3">Verification</th>
                    <th className="px-3 py-3 text-right">Lots</th>
                    <th className="px-3 py-3 text-right">Gross sales</th>
                    <th className="px-3 py-3 text-right">Commission</th>
                    <th className="px-3 py-3">Rating</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.slice.map((s) => {
                    const st = sellerStats(s);
                    return (
                      <tr key={s.id} className="border-b border-border/60 last:border-0 hover:bg-paper-50">
                        <td className="px-5 py-3">
                          <button onClick={() => setView(s)} className="flex items-center gap-3 text-left cursor-pointer">
                            <Avatar name={s.name} hue={s.hue} size="sm" />
                            <span className="min-w-0">
                              <span className="block max-w-[190px] truncate text-[13px] font-semibold text-ink-900 hover:text-gold-800">{s.name}</span>
                              <span className="block text-[11.5px] text-ink-400">{s.city}, {s.state}</span>
                            </span>
                          </button>
                        </td>
                        <td className="max-w-[170px] truncate px-3 py-3 text-[12.5px] text-ink-600">{s.specialisation}</td>
                        <td className="px-3 py-3"><StatusBadge status={s.verification} /></td>
                        <td className="tnum px-3 py-3 text-right text-ink-800">{st.lots}<span className="block text-[11px] text-ink-400">{st.sold} sold</span></td>
                        <td className="tnum px-3 py-3 text-right font-semibold text-ink-900">{formatMoney(st.gross, currency, { compact: true })}</td>
                        <td className="tnum px-3 py-3 text-right text-ink-700">{s.commissionRate}%</td>
                        <td className="px-3 py-3"><span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-ink-800"><Star className="size-3.5 fill-gold-500 text-gold-500" /> {s.rating.toFixed(1)}</span></td>
                        <td className="px-5 py-3 text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild><Button size="icon-sm" variant="ghost" aria-label={`Actions for ${s.name}`}><MoreHorizontal className="size-4" /></Button></DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-56">
                              <DropdownMenuItem onClick={() => setView(s)}><Search /> View profile</DropdownMenuItem>
                              {canEdit && <DropdownMenuItem onClick={() => openEdit(s)}><PencilLine /> Edit &amp; commission</DropdownMenuItem>}
                              {canApprove && s.verification !== "verified" && <DropdownMenuItem onClick={() => openReview(s, "verified")}><CheckCircle2 /> Approve verification</DropdownMenuItem>}
                              {canApprove && s.verification === "verified" && <DropdownMenuItem onClick={() => openReview(s, "pending")}><BadgeCheck /> Move back to pending review</DropdownMenuItem>}
                              {canApprove && s.verification !== "rejected" && (
                                <>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem variant="destructive" onClick={() => openReview(s, "rejected")}><Ban /> Reject verification</DropdownMenuItem>
                                </>
                              )}
                              {sellerStats(s).live > 0 && <DropdownMenuItem asChild><Link href={`/auctions?seller=${s.id}`}><Star /> View live lots</Link></DropdownMenuItem>}
                              {sellerStats(s).live === 0 && <DropdownMenuItem disabled><StarOff /> No live lots</DropdownMenuItem>}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pager page={paged.page} pageCount={paged.pageCount} total={paged.total} pageSize={paged.pageSize} onPage={paged.setPage} unit="sellers" />
          </>
        )}
      </Panel>

      {/* View seller */}
      <Dialog open={!!view} onOpenChange={(o) => { if (!o) setView(null); }}>
        <DialogContent className="max-h-[90dvh] max-w-xl overflow-y-auto scroll-thin">
          {view && (() => {
            const st = sellerStats(view);
            return (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-3"><Avatar name={view.name} hue={view.hue} size="md" /> {view.name}</DialogTitle>
                  <DialogDescription>{view.specialisation} · {view.city}, {view.state}</DialogDescription>
                </DialogHeader>
                <DialogBody className="space-y-5">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-lg border border-border bg-paper-50 p-3"><p className="label-caps">Lots</p><p className="tnum mt-1 font-display text-xl font-semibold text-ink-900">{st.lots}</p></div>
                    <div className="rounded-lg border border-border bg-paper-50 p-3"><p className="label-caps">Live</p><p className="tnum mt-1 font-display text-xl font-semibold text-ink-900">{st.live}</p></div>
                    <div className="rounded-lg border border-border bg-paper-50 p-3"><p className="label-caps">Sold</p><p className="tnum mt-1 font-display text-xl font-semibold text-ink-900">{st.sold}</p></div>
                    <div className="rounded-lg border border-gold-200 bg-gold-50 p-3"><p className="label-caps text-gold-800">Gross sales</p><p className="tnum mt-1 font-display text-[17px] font-semibold text-ink-950">{formatMoney(st.gross, currency, { compact: true })}</p></div>
                  </div>
                  <div className="rounded-lg border border-border bg-paper-50 p-4">
                    <p className="label-caps">About the gallery</p>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-ink-700">{view.about}</p>
                  </div>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-[13px]">
                    <div><dt className="label-caps">Owner</dt><dd className="mt-1 font-medium text-ink-900">{view.ownerName}</dd></div>
                    <div><dt className="label-caps">Verification</dt><dd className="mt-1"><StatusBadge status={view.verification} /></dd></div>
                    <div><dt className="label-caps">Email</dt><dd className="mt-1 flex items-center gap-1.5 text-ink-700"><Mail className="size-3.5 text-ink-400" /> {view.email}</dd></div>
                    <div><dt className="label-caps">Phone</dt><dd className="mt-1 flex items-center gap-1.5 text-ink-700"><Phone className="size-3.5 text-ink-400" /> {view.phone}</dd></div>
                    <div><dt className="label-caps">GSTIN</dt><dd className="mt-1 font-mono text-[12px] font-semibold text-ink-900">{view.gstin}</dd></div>
                    <div><dt className="label-caps">PAN</dt><dd className="mt-1 font-mono text-[12px] font-semibold text-ink-900">{view.pan}</dd></div>
                    <div><dt className="label-caps">Commission rate</dt><dd className="mt-1 font-semibold text-ink-900">{view.commissionRate}%</dd></div>
                    <div><dt className="label-caps">Rating</dt><dd className="mt-1 font-semibold text-ink-900">{view.rating.toFixed(1)} / 5</dd></div>
                    <div><dt className="label-caps">Joined</dt><dd className="mt-1 font-medium text-ink-900">{formatDate(view.joinedAt)}</dd></div>
                    <div><dt className="label-caps">Bank account</dt><dd className="mt-1 font-mono text-[12px] font-medium text-ink-900">{view.bankAccount}</dd></div>
                  </dl>
                  {view.verificationNote && (
                    <div className="rounded-lg border border-gold-300 bg-gold-50 px-3.5 py-3 text-[12.5px] text-gold-900"><span className="font-semibold">Verification note:</span> {view.verificationNote}</div>
                  )}
                </DialogBody>
                <DialogFooter>
                  {canApprove && view.verification === "pending" && <Button variant="gold" onClick={() => { const s = view; setView(null); openReview(s, "verified"); }}><CheckCircle2 /> Approve</Button>}
                  {canEdit && <Button variant="outline" onClick={() => { const s = view; setView(null); openEdit(s); }}><PencilLine /> Edit</Button>}
                  <Button variant="ghost" onClick={() => setView(null)}>Close</Button>
                </DialogFooter>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* Verification review */}
      <Dialog open={!!review} onOpenChange={(o) => { if (!o) setReview(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{review?.decision === "verified" ? "Approve" : "Reject"} verification</DialogTitle>
            <DialogDescription>{review?.seller.name} · add a note that will be recorded against their account.</DialogDescription>
          </DialogHeader>
          <DialogBody>
            <Field>
              <Label htmlFor="verify-note">Reviewer note</Label>
              <Textarea id="verify-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
              <FieldError>{note.trim().length < 8 ? "Please add a note of at least 8 characters" : undefined}</FieldError>
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReview(null)}>Cancel</Button>
            <Button
              variant={review?.decision === "verified" ? "gold" : "destructive"}
              onClick={() => {
                if (!review) return;
                if (note.trim().length < 8) { toast.error("Please add a reviewer note"); return; }
                const res = setVerification(review.seller.id, review.decision, note.trim());
                if (res.ok) toast.success(res.message); else toast.error(res.message);
                setReview(null);
              }}
            >
              {review?.decision === "verified" ? "Approve verification" : "Reject verification"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit seller */}
      <Dialog open={!!edit} onOpenChange={(o) => { if (!o) setEdit(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit seller</DialogTitle>
            <DialogDescription>Update business details and commission rate for {edit?.name}.</DialogDescription>
          </DialogHeader>
          <DialogBody className="grid gap-4 sm:grid-cols-2">
            <Field className="sm:col-span-2"><Label>Business name</Label><Input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} aria-invalid={!!editErr.name} /><FieldError>{editErr.name}</FieldError></Field>
            <Field><Label>Owner</Label><Input value={editForm.ownerName} onChange={(e) => setEditForm({ ...editForm, ownerName: e.target.value })} /></Field>
            <Field><Label>Email</Label><Input value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} aria-invalid={!!editErr.email} /><FieldError>{editErr.email}</FieldError></Field>
            <Field><Label>Phone</Label><Input value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} /></Field>
            <Field><Label>Commission %</Label><Input type="number" min={0} max={30} step={0.5} value={editForm.commissionRate} onChange={(e) => setEditForm({ ...editForm, commissionRate: e.target.value })} aria-invalid={!!editErr.rate} /><FieldError>{editErr.rate}</FieldError></Field>
            <Field className="sm:col-span-2"><Label>Specialisation</Label><Input value={editForm.specialisation} onChange={(e) => setEditForm({ ...editForm, specialisation: e.target.value })} /></Field>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEdit(null)}>Cancel</Button>
            <Button variant="gold" onClick={saveEdit}>Save changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
