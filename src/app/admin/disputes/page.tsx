"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Clock3, Download, Gavel, LifeBuoy, MessageSquarePlus, Search, ShieldAlert, User, X } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { useCurrentActor } from "@/hooks/useSession";
import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { FilterChips, MetricCard, Panel, Pager, downloadCsv, relTime, usePaged } from "@/components/dashboards/widgets";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Label, Field } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { formatDateTimeShort, cn } from "@/lib/utils";
import type { Dispute, DisputeStatus } from "@/types";

const PRIORITY_VARIANT: Record<Dispute["priority"], "destructive" | "warning" | "muted"> = { high: "destructive", medium: "warning", low: "muted" };

export default function AdminDisputesPage() {
  const actor = useCurrentActor();
  const disputes = useAppStore((s) => s.disputes);
  const addNote = useAppStore((s) => s.addDisputeNote);
  const resolveDispute = useAppStore((s) => s.resolveDispute);

  const [filter, setFilter] = React.useState<"all" | DisputeStatus>("all");
  const [priority, setPriority] = React.useState<"all" | Dispute["priority"]>("all");
  const [query, setQuery] = React.useState("");
  const [openId, setOpenId] = React.useState<string | null>(null);
  const [note, setNote] = React.useState("");
  const [resolution, setResolution] = React.useState("");
  const [verdict, setVerdict] = React.useState<DisputeStatus>("resolved");

  const list = React.useMemo(() => [...disputes].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)), [disputes]);
  const filtered = list.filter((d) => (filter === "all" || d.status === filter) && (priority === "all" || d.priority === priority) && (!query.trim() || `${d.ref} ${d.subject} ${d.raisedByName} ${d.auctionTitle}`.toLowerCase().includes(query.trim().toLowerCase())));
  const paged = usePaged(filtered, 7);
  const open = list.find((d) => d.id === openId) ?? null;

  React.useEffect(() => { if (open) { setNote(""); setResolution(open.resolution ?? ""); setVerdict(open.status === "resolved" || open.status === "rejected" ? open.status : "resolved"); } }, [open?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const openCount = list.filter((d) => d.status !== "resolved" && d.status !== "rejected").length;

  const exportCsv = () => {
    downloadCsv("darbar-disputes.csv", [
      ["Ref", "Raised", "Raised by", "Against", "Category", "Subject", "Priority", "Status", "Resolution"],
      ...filtered.map((d) => [d.ref, d.createdAt, d.raisedByName, d.againstName, d.category, d.subject, d.priority, d.status, d.resolution ?? ""]),
    ]);
    toast.success("Disputes exported", { description: `${filtered.length} rows saved.` });
  };

  const submitResolution = () => {
    if (!open) return;
    if (verdict !== "resolved" && verdict !== "rejected" && resolution.trim().length < 8) { toast.error("Add a note so the case file records the next step"); return; }
    if ((verdict === "resolved" || verdict === "rejected") && resolution.trim().length < 12) { toast.error("Please write a resolution of at least 12 characters"); return; }
    const res = resolveDispute(open.id, resolution.trim() || "Case moved forward for further review.", verdict, actor.name);
    if (res.ok) { toast.success(res.message, { description: verdict === "resolved" ? "The complainant has been notified and the case is closed." : verdict === "rejected" ? "The dispute was rejected and the complainant notified." : "Status updated." }); setOpenId(null); }
    else toast.error(res.message);
  };

  const addInternalNote = () => {
    if (!open) return;
    if (note.trim().length < 4) { toast.error("Add a short note first"); return; }
    addNote(open.id, note.trim(), actor.name);
    setNote("");
    toast.success("Note added to case file");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Commerce"
        title="Disputes & complaints"
        description="Buyer and seller complaints with a full case file. Investigate, add notes and record an outcome."
        actions={<Button variant="outline" size="sm" onClick={exportCsv}><Download /> Export CSV</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total cases" value={String(list.length)} icon={LifeBuoy} accent="gold" hint="all time" />
        <MetricCard label="Open cases" value={String(openCount)} icon={Clock3} accent={openCount ? "red" : "green"} hint="need a decision" />
        <MetricCard label="High priority" value={String(list.filter((d) => d.priority === "high" && d.status !== "resolved" && d.status !== "rejected").length)} icon={AlertTriangle} accent={list.some((d) => d.priority === "high" && d.status !== "resolved") ? "red" : "green"} hint="escalated" />
        <MetricCard label="Resolved" value={String(list.filter((d) => d.status === "resolved").length)} icon={CheckCircle2} accent="green" hint={`${list.filter((d) => d.status === "rejected").length} rejected`} />
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 xl:flex-row xl:items-center">
        <FilterChips value={filter} onChange={setFilter} options={[
          { value: "all", label: "All", count: list.length },
          { value: "open", label: "Open", count: list.filter((d) => d.status === "open").length },
          { value: "under_review", label: "Under review", count: list.filter((d) => d.status === "under_review").length },
          { value: "escalated", label: "Escalated", count: list.filter((d) => d.status === "escalated").length },
          { value: "resolved", label: "Resolved", count: list.filter((d) => d.status === "resolved").length },
          { value: "rejected", label: "Rejected", count: list.filter((d) => d.status === "rejected").length },
        ]} />
        <div className="relative flex-1 xl:max-w-[230px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search cases…" className="pl-9" aria-label="Search disputes" />
          {query && <button onClick={() => setQuery("")} className="absolute top-1/2 right-2.5 -translate-y-1/2 text-ink-400 hover:text-ink-700 cursor-pointer" aria-label="Clear search"><X className="size-4" /></button>}
        </div>
        <Select value={priority} onValueChange={(v) => setPriority(v as typeof priority)}>
          <SelectTrigger className="xl:w-[160px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All priorities</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="low">Low</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Panel padded={false}>
        {filtered.length === 0 ? (
          <div className="p-5"><EmptyState compact icon={<LifeBuoy />} title="No disputes match" description="Try a different filter." /></div>
        ) : (
          <>
            <div className="overflow-x-auto scroll-thin">
              <table className="w-full min-w-[980px] text-sm">
                <thead>
                  <tr className="border-b border-border/70 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">
                    <th className="px-5 py-3">Case</th>
                    <th className="px-3 py-3">Parties</th>
                    <th className="px-3 py-3">Category</th>
                    <th className="px-3 py-3">Priority</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Opened</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.slice.map((d) => (
                    <tr key={d.id} className="border-b border-border/60 last:border-0 hover:bg-paper-50">
                      <td className="px-5 py-3">
                        <p className="font-mono text-[11.5px] font-semibold text-ink-500">{d.ref}</p>
                        <p className="mt-0.5 max-w-[260px] truncate text-[13px] font-semibold text-ink-900">{d.subject}</p>
                        <p className="max-w-[260px] truncate text-[11.5px] text-ink-400">{d.auctionTitle}</p>
                      </td>
                      <td className="px-3 py-3 text-[12.5px]">
                        <p className="text-ink-800"><span className="text-ink-400">By </span>{d.raisedByName}</p>
                        <p className="text-ink-600"><span className="text-ink-400">vs </span>{d.againstName}</p>
                      </td>
                      <td className="px-3 py-3"><Badge variant="outline">{d.category}</Badge></td>
                      <td className="px-3 py-3"><Badge variant={PRIORITY_VARIANT[d.priority]}>{d.priority}</Badge></td>
                      <td className="px-3 py-3"><StatusBadge status={d.status} /></td>
                      <td className="px-3 py-3 text-[12px] text-ink-500">{relTime(d.createdAt)}<span className="block text-[11px] text-ink-400">{d.notes.length} note{d.notes.length === 1 ? "" : "s"}</span></td>
                      <td className="px-5 py-3 text-right"><Button size="sm" variant={d.status === "resolved" || d.status === "rejected" ? "ghost" : "outline"} onClick={() => setOpenId(d.id)}>{d.status === "resolved" || d.status === "rejected" ? "View case" : "Review case"}</Button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager page={paged.page} pageCount={paged.pageCount} total={paged.total} pageSize={paged.pageSize} onPage={paged.setPage} unit="cases" />
          </>
        )}
      </Panel>

      {/* Case detail + resolution */}
      <Dialog open={!!open} onOpenChange={(o) => { if (!o) setOpenId(null); }}>
        <DialogContent className="max-h-[92dvh] max-w-2xl overflow-hidden">
          {open && (
            <>
              <DialogHeader>
                <DialogTitle className="flex flex-wrap items-center gap-2">{open.ref} · {open.subject} <StatusBadge status={open.status} /></DialogTitle>
                <DialogDescription>
                  {open.category} · priority <span className="font-semibold capitalize">{open.priority}</span> · opened {formatDateTimeShort(open.createdAt)}
                </DialogDescription>
              </DialogHeader>
              <DialogBody className="max-h-[62dvh] space-y-5 overflow-y-auto scroll-thin">
                <div className="rounded-lg border border-border bg-paper-50 p-4">
                  <p className="label-caps">Complaint</p>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-ink-800">{open.description}</p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border border-border p-3">
                    <p className="label-caps">Raised by</p>
                    <p className="mt-1 flex items-center gap-1.5 text-[13px] font-semibold text-ink-900"><User className="size-3.5 text-ink-400" /> {open.raisedByName}</p>
                    <p className="font-mono text-[11px] text-ink-400">{open.raisedById.toUpperCase()}</p>
                  </div>
                  <div className="rounded-lg border border-border p-3">
                    <p className="label-caps">Against</p>
                    <p className="mt-1 flex items-center gap-1.5 text-[13px] font-semibold text-ink-900"><Gavel className="size-3.5 text-ink-400" /> {open.againstName}</p>
                    <p className="font-mono text-[11px] text-ink-400">{open.againstId.toUpperCase()}</p>
                  </div>
                </div>

                <div>
                  <p className="label-caps">Lot in question</p>
                  <Link href={`/auction/${open.auctionId}`} className="mt-1 inline-block text-[13px] font-semibold text-gold-800 hover:underline">{open.auctionTitle} →</Link>
                </div>

                <div>
                  <p className="label-caps">Case file ({open.notes.length})</p>
                  <ul className="mt-2 space-y-2">
                    {open.notes.map((n, i) => (
                      <li key={i} className="rounded-lg border border-border bg-white px-3.5 py-2.5">
                        <div className="flex items-center justify-between gap-2 text-[11.5px]">
                          <span className="font-semibold text-ink-800">{n.author}</span>
                          <span className="text-ink-400">{relTime(n.at)}</span>
                        </div>
                        <p className="mt-1 text-[13px] leading-relaxed text-ink-700">{n.note}</p>
                      </li>
                    ))}
                  </ul>
                </div>

                {(open.status === "resolved" || open.status === "rejected") ? (
                  <div className={cn("rounded-lg border px-4 py-3.5", open.status === "resolved" ? "border-[#bfdfca] bg-[#eef8f1]" : "border-[#f3c2bd] bg-[#fdf1ef]")}>
                    <p className={cn("text-[11px] font-semibold uppercase tracking-[0.1em]", open.status === "resolved" ? "text-[#17603c]" : "text-[#a3241c]")}>
                      {open.status === "resolved" ? "Resolution" : "Rejection note"}
                    </p>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-ink-800">{open.resolution}</p>
                    {open.resolvedAt && <p className="mt-1.5 text-[11.5px] text-ink-500">Closed {formatDateTimeShort(open.resolvedAt)}</p>}
                  </div>
                ) : (
                  <>
                    <div>
                      <Label htmlFor="case-note">Add an internal note</Label>
                      <div className="mt-1.5 flex gap-2">
                        <Textarea id="case-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Record findings, calls made, evidence requested…" className="flex-1" />
                        <Button variant="outline" onClick={addInternalNote} className="self-end"><MessageSquarePlus className="size-4" /> Add note</Button>
                      </div>
                    </div>

                    <div className="rounded-lg border border-gold-300 bg-gold-50/70 p-4">
                      <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.1em] text-gold-900"><ShieldAlert className="size-4" /> Record a decision</div>
                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        <div>
                          <Label>Outcome</Label>
                          <Select value={verdict} onValueChange={(v) => setVerdict(v as DisputeStatus)}>
                            <SelectTrigger className="mt-1.5 bg-white"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="under_review">Keep under review</SelectItem>
                              <SelectItem value="escalated">Escalate (senior panel)</SelectItem>
                              <SelectItem value="resolved">Resolve in favour of complainant</SelectItem>
                              <SelectItem value="rejected">Reject complaint</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Notify complainant</Label>
                          <div className="mt-1.5 flex h-10 items-center rounded-md border border-input bg-white px-3 text-[12.5px] text-ink-600">
                            {open.raisedById ? "In-app notification + email" : "No linked bidder account"}
                          </div>
                        </div>
                      </div>
                      <div className="mt-3">
                        <Label htmlFor="case-res">{verdict === "resolved" || verdict === "rejected" ? "Resolution note (visible to both parties)" : "Review note"}</Label>
                        <Textarea id="case-res" rows={3} value={resolution} onChange={(e) => setResolution(e.target.value)} className="mt-1.5 bg-white" placeholder={verdict === "resolved" ? "e.g. Full refund issued; seller cautioned about condition reporting." : "e.g. Awaiting independent authentication report."} />
                      </div>
                    </div>
                  </>
                )}
              </DialogBody>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpenId(null)}>Close</Button>
                {open.status !== "resolved" && open.status !== "rejected" && <Button variant="gold" onClick={submitResolution}>{verdict === "resolved" ? "Resolve case" : verdict === "rejected" ? "Reject complaint" : "Update status"}</Button>}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
