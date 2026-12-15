"use client";

import * as React from "react";
import { BookOpen, CheckCircle2, Clock3, Headphones, LifeBuoy, Mail, MessageSquareText, Search, Send, X } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { useCurrentActor } from "@/hooks/useSession";
import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { FilterChips, MetricCard, Panel, Pager, relTime, usePaged } from "@/components/dashboards/widgets";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatDateTimeShort, cn } from "@/lib/utils";
import type { SupportTicket } from "@/types";

const QUICK_ANSWERS = [
  { t: "A bidder says they were outbid at the last second", d: "Check the bid ledger for the lot; anti-sniping extends the close by 2 minutes on any late bid. Explain the extension and share the timestamps." },
  { t: "Payment made but order still pending", d: "Verify the transaction status in Payments. If completed, reconcile the order to 'Paid' so the seller can begin processing." },
  { t: "Seller wants to withdraw a lot before close", d: "Only auction managers may cancel a live lot. Pause it first to protect bidding integrity, then record the reason in the audit log." },
  { t: "Buyer claims the item is not as described", d: "Raise a dispute with category 'Item Not as Described'. Request photographs and hold the payout until a decision is recorded." },
];

export default function AdminSupportPage() {
  const actor = useCurrentActor();
  const tickets = useAppStore((s) => s.tickets);
  const replyTicket = useAppStore((s) => s.replyTicket);
  const setTicketStatus = useAppStore((s) => s.setTicketStatus);

  const [filter, setFilter] = React.useState<"all" | SupportTicket["status"]>("all");
  const [query, setQuery] = React.useState("");
  const [selectedId, setSelectedId] = React.useState<string | null>(tickets[0]?.id ?? null);
  const [reply, setReply] = React.useState("");
  const [openGuide, setOpenGuide] = React.useState<number | null>(0);

  const sorted = React.useMemo(() => [...tickets].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)), [tickets]);
  const filtered = sorted.filter((t) => (filter === "all" || t.status === filter) && (!query.trim() || `${t.ref} ${t.name} ${t.subject} ${t.email}`.toLowerCase().includes(query.trim().toLowerCase())));
  const paged = usePaged(filtered, 5);
  const selected = sorted.find((t) => t.id === selectedId) ?? null;

  const sendReply = () => {
    if (!selected) return;
    if (reply.trim().length < 4) { toast.error("Write a reply first"); return; }
    replyTicket(selected.id, reply.trim(), actor.name);
    setReply("");
    toast.success("Reply sent", { description: `Support ticket ${selected.ref} updated.` });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Support"
        title="Help & support desk"
        description="Contact-form enquiries from the public website, plus a quick-reference guide for the team."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total tickets" value={String(tickets.length)} icon={LifeBuoy} accent="gold" hint="from the contact form" />
        <MetricCard label="Open" value={String(tickets.filter((t) => t.status === "open").length)} icon={Clock3} accent={tickets.some((t) => t.status === "open") ? "red" : "green"} hint="awaiting a reply" />
        <MetricCard label="In progress" value={String(tickets.filter((t) => t.status === "in_progress").length)} icon={MessageSquareText} accent="ink" hint="being handled" />
        <MetricCard label="Resolved" value={String(tickets.filter((t) => t.status === "resolved").length)} icon={CheckCircle2} accent="green" hint="closed enquiries" />
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Ticket list */}
        <div className="space-y-4 xl:col-span-5">
          <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 sm:flex-row sm:items-center">
            <FilterChips value={filter} onChange={setFilter} options={[{ value: "all", label: "All", count: tickets.length }, { value: "open", label: "Open", count: tickets.filter((t) => t.status === "open").length }, { value: "in_progress", label: "In progress", count: tickets.filter((t) => t.status === "in_progress").length }, { value: "resolved", label: "Resolved", count: tickets.filter((t) => t.status === "resolved").length }]} />
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search tickets…" className="pl-9" aria-label="Search tickets" />
              {query && <button onClick={() => setQuery("")} className="absolute top-1/2 right-2.5 -translate-y-1/2 text-ink-400 hover:text-ink-700 cursor-pointer" aria-label="Clear search"><X className="size-4" /></button>}
            </div>
          </div>
          <Panel padded={false}>
            {filtered.length === 0 ? (
              <div className="p-5"><EmptyState compact icon={<Headphones />} title="No tickets match" description="Try another filter." /></div>
            ) : (
              <>
                <ul className="divide-y divide-border/70">
                  {paged.slice.map((t) => (
                    <li key={t.id}>
                      <button onClick={() => { setSelectedId(t.id); setReply(""); }} className={cn("w-full px-5 py-4 text-left transition-colors cursor-pointer", selectedId === t.id ? "bg-gold-50/70" : "hover:bg-paper-50")}>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-semibold text-ink-500">{t.ref}</span>
                          <StatusBadge status={t.status} />
                        </div>
                        <p className="mt-1 text-[13.5px] font-semibold text-ink-900">{t.subject}</p>
                        <p className="mt-0.5 text-[12px] text-ink-500">{t.name} · {t.email}</p>
                        <p className="mt-1 text-[11.5px] text-ink-400">{relTime(t.createdAt)} · {t.replies.length} repl{t.replies.length === 1 ? "y" : "ies"}</p>
                      </button>
                    </li>
                  ))}
                </ul>
                <Pager page={paged.page} pageCount={paged.pageCount} total={paged.total} pageSize={paged.pageSize} onPage={paged.setPage} unit="tickets" />
              </>
            )}
          </Panel>
        </div>

        {/* Ticket detail */}
        <div className="xl:col-span-7">
          {selected ? (
            <Panel
              title={`${selected.ref} — ${selected.subject}`}
              description={`From ${selected.name} (${selected.email}) · received ${formatDateTimeShort(selected.createdAt)}`}
              action={
                <Select value={selected.status} onValueChange={(v) => { setTicketStatus(selected.id, v as SupportTicket["status"]); toast.success(`Ticket ${selected.ref} marked ${(v as string).replace("_", " ")}`); }}>
                  <SelectTrigger size="sm" className="w-[140px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">Open</SelectItem>
                    <SelectItem value="in_progress">In progress</SelectItem>
                    <SelectItem value="resolved">Resolved</SelectItem>
                  </SelectContent>
                </Select>
              }
            >
              <div className="space-y-4">
                <div className="rounded-lg border border-border bg-paper-50 p-4">
                  <p className="label-caps">Original message</p>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-ink-800">{selected.message}</p>
                </div>

                {selected.replies.length > 0 && (
                  <div>
                    <p className="label-caps">Conversation</p>
                    <ul className="mt-2 space-y-2.5">
                      {selected.replies.map((r, i) => (
                        <li key={i} className={cn("rounded-lg border px-4 py-3", r.author === selected.name ? "border-border bg-white" : "border-gold-200 bg-gold-50/70")}>
                          <div className="flex items-center justify-between gap-2 text-[11.5px]">
                            <span className="font-semibold text-ink-800">{r.author === selected.name ? "Customer" : r.author}{r.author !== selected.name ? " · Support" : ""}</span>
                            <span className="text-ink-400">{formatDateTimeShort(r.at)}</span>
                          </div>
                          <p className="mt-1 text-[13px] leading-relaxed text-ink-700">{r.message}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <label htmlFor="ticket-reply" className="label-caps">Reply to customer</label>
                  <Textarea id="ticket-reply" rows={3} value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Write a helpful reply…" className="mt-1.5" />
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11.5px] text-ink-400">Replying as {actor.name} · replies are recorded on the ticket.</p>
                    <div className="flex gap-2">
                      {selected.status !== "resolved" && <Button variant="outline" size="sm" onClick={() => { setTicketStatus(selected.id, "resolved"); toast.success(`Ticket ${selected.ref} resolved`); }}><CheckCircle2 className="size-3.5" /> Mark resolved</Button>}
                      <Button size="sm" variant="gold" onClick={sendReply}><Send className="size-3.5" /> Send reply</Button>
                    </div>
                  </div>
                </div>
              </div>
            </Panel>
          ) : (
            <EmptyState icon={<Headphones />} title="Select a ticket" description="Choose a ticket on the left to read and reply." />
          )}

          {/* Quick answers */}
          <Panel className="mt-6" title="Quick-reference playbook" description="Common enquiries and how to handle them" action={<Badge variant="outline"><BookOpen className="size-3" /> Internal</Badge>}>
            <ul className="space-y-2">
              {QUICK_ANSWERS.map((q, i) => (
                <li key={q.t} className="rounded-lg border border-border">
                  <button onClick={() => setOpenGuide(openGuide === i ? null : i)} aria-expanded={openGuide === i} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left cursor-pointer">
                    <span className="text-[13px] font-semibold text-ink-900">{q.t}</span>
                    <span className="text-[18px] leading-none text-ink-400">{openGuide === i ? "−" : "+"}</span>
                  </button>
                  {openGuide === i && <p className="px-4 pb-3.5 text-[12.5px] leading-relaxed text-ink-600">{q.d}</p>}
                </li>
              ))}
            </ul>
            <p className="mt-4 flex items-center gap-1.5 text-[12px] text-ink-500"><Mail className="size-3.5 text-gold-700" /> Escalation: support@auctiondemo.com · +91 22 4000 1200</p>
          </Panel>
        </div>
      </div>
    </div>
  );
}
