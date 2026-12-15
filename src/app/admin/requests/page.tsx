"use client";

import * as React from "react";
import { CheckCircle2, Clock3, FileClock, MessageSquareText, RotateCcw, Search, X, XCircle } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { useCurrency } from "@/hooks/useData";
import { useCurrentActor, hasPermission } from "@/hooks/useSession";
import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { FilterChips, MetricCard, Panel, Pager, usePaged } from "@/components/dashboards/widgets";
import { SmartImage } from "@/components/shared/smart-image";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Label, Field } from "@/components/ui/input";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { formatDateTimeShort, formatMoney, cn } from "@/lib/utils";
import type { AuctionRequest, RequestStatus } from "@/types";

export default function AdminRequestsPage() {
  const actor = useCurrentActor();
  const canReview = hasPermission(actor, "auctions.publish") || hasPermission(actor, "auctions.create");
  const requests = useAppStore((s) => s.requests);
  const sellers = useAppStore((s) => s.sellers);
  const categories = useAppStore((s) => s.categories);
  const reviewRequest = useAppStore((s) => s.reviewRequest);
  const convertRequestToAuction = useAppStore((s) => s.convertRequestToAuction);
  const currency = useCurrency();

  const [filter, setFilter] = React.useState<"all" | RequestStatus>("all");
  const [query, setQuery] = React.useState("");
  const [decision, setDecision] = React.useState<{ req: AuctionRequest; verdict: "approved" | "rejected" | "changes_requested" } | null>(null);
  const [note, setNote] = React.useState("");
  const [converting, setConverting] = React.useState<AuctionRequest | null>(null);

  const filtered = React.useMemo(() => {
    return requests
      .filter((r) => (filter === "all" || r.status === filter) && (!query.trim() || `${r.title} ${r.ref} ${sellers.find((s) => s.id === r.sellerId)?.name ?? ""}`.toLowerCase().includes(query.trim().toLowerCase())))
      .sort((a, b) => +new Date(b.submittedAt) - +new Date(a.submittedAt));
  }, [requests, filter, query, sellers]);
  const paged = usePaged(filtered, 6);

  const openDecision = (req: AuctionRequest, verdict: "approved" | "rejected" | "changes_requested") => {
    setDecision({ req, verdict });
    setNote(
      verdict === "approved" ? "Approved for the upcoming curated sale. Our cataloguing team will schedule photography and confirm the estimate."
      : verdict === "rejected" ? "We are unable to accept this lot at this time — the estimate could not be supported by comparable results."
      : "Please add a provenance note and clearer photographs of condition. The lot can be fast-tracked once received.",
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Saleroom"
        title="Auction requests"
        description="Lots submitted by sellers for specialist review. Approve to create a scheduled auction, request changes, or decline."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total requests" value={String(requests.length)} icon={FileClock} accent="gold" hint="all time" />
        <MetricCard label="Awaiting review" value={String(requests.filter((r) => r.status === "pending").length)} icon={Clock3} accent={requests.some((r) => r.status === "pending") ? "red" : "green"} hint="oldest first" />
        <MetricCard label="Approved" value={String(requests.filter((r) => r.status === "approved").length)} icon={CheckCircle2} accent="green" hint="ready to convert" />
        <MetricCard label="Changes / rejected" value={String(requests.filter((r) => r.status === "changes_requested" || r.status === "rejected").length)} icon={XCircle} accent="ink" hint="returned to seller" />
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 sm:flex-row sm:items-center">
        <FilterChips value={filter} onChange={setFilter} options={[
          { value: "all", label: "All", count: requests.length },
          { value: "pending", label: "Pending", count: requests.filter((r) => r.status === "pending").length },
          { value: "approved", label: "Approved", count: requests.filter((r) => r.status === "approved").length },
          { value: "changes_requested", label: "Changes", count: requests.filter((r) => r.status === "changes_requested").length },
          { value: "rejected", label: "Rejected", count: requests.filter((r) => r.status === "rejected").length },
        ]} />
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search lot or gallery…" className="pl-9" aria-label="Search requests" />
          {query && <button onClick={() => setQuery("")} className="absolute top-1/2 right-2.5 -translate-y-1/2 text-ink-400 hover:text-ink-700 cursor-pointer" aria-label="Clear search"><X className="size-4" /></button>}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={<FileClock />} title="No requests in this view" description="Seller requests will appear here as they are submitted." />
      ) : (
        <Panel padded={false}>
          <div className="divide-y divide-border/70">
            {paged.slice.map((r) => {
              const seller = sellers.find((s) => s.id === r.sellerId);
              return (
                <article key={r.id} className="grid gap-0 sm:grid-cols-[132px_1fr]">
                  <div className="relative hidden min-h-[140px] bg-ink-900 sm:block"><SmartImage src={r.image} alt={r.title} /></div>
                  <div className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                          {r.ref} · {seller?.name ?? "Unknown seller"} · submitted {formatDateTimeShort(r.submittedAt)}
                        </p>
                        <h3 className="mt-1 font-display text-[19px] font-semibold text-ink-900">{r.title}</h3>
                        <p className="mt-0.5 text-[12.5px] text-ink-500">
                          {categories.find((c) => c.id === r.categoryId)?.name} · {r.condition} · Seller rating {seller?.rating.toFixed(1) ?? "—"}
                        </p>
                      </div>
                      <StatusBadge status={r.status} className="shrink-0" />
                    </div>
                    <p className="mt-3 line-clamp-2 max-w-3xl text-[13px] leading-relaxed text-ink-600">{r.description}</p>
                    <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-[12.5px]">
                      <span><span className="text-ink-400">Starting </span><span className="tnum font-semibold text-ink-900">{formatMoney(r.startingPrice, currency)}</span></span>
                      <span><span className="text-ink-400">Reserve </span><span className="tnum font-semibold text-ink-900">{r.reservePrice > 0 ? formatMoney(r.reservePrice, currency) : "None"}</span></span>
                      <span><span className="text-ink-400">Desired start </span><span className="font-medium text-ink-800">{formatDateTimeShort(r.desiredStartAt)}</span></span>
                      <span><span className="text-ink-400">Seller commission </span><span className="font-medium text-ink-800">{seller?.commissionRate ?? 8}%</span></span>
                    </div>
                    {r.reviewNote && r.status !== "pending" && (
                      <div className={cn("mt-3 flex items-start gap-2 rounded-md border px-3 py-2 text-[12.5px]", r.status === "approved" ? "border-[#bfdfca] bg-[#eef8f1] text-[#17603c]" : r.status === "rejected" ? "border-[#f3c2bd] bg-[#fdf1ef] text-[#a3241c]" : "border-gold-300 bg-gold-50 text-gold-900")}>
                        <MessageSquareText className="mt-0.5 size-3.5 shrink-0" />
                        <span><span className="font-semibold">Note to seller:</span> {r.reviewNote}</span>
                      </div>
                    )}
                    <div className="mt-4 flex flex-wrap gap-2">
                      {r.status === "pending" && canReview && (
                        <>
                          <Button size="sm" variant="gold" onClick={() => openDecision(r, "approved")}><CheckCircle2 className="size-3.5" /> Approve</Button>
                          <Button size="sm" variant="outline" onClick={() => openDecision(r, "changes_requested")}><RotateCcw className="size-3.5" /> Request changes</Button>
                          <Button size="sm" variant="ghost" className="text-[#a3241c]" onClick={() => openDecision(r, "rejected")}><XCircle className="size-3.5" /> Reject</Button>
                        </>
                      )}
                      {r.status === "approved" && canReview && (
                        <Button size="sm" variant="dark" onClick={() => setConverting(r)}><CheckCircle2 className="size-3.5" /> Convert to scheduled auction</Button>
                      )}
                      {r.status === "changes_requested" && <span className="text-[12.5px] text-ink-500">Awaiting revised submission from the seller.</span>}
                      {r.status === "rejected" && <span className="text-[12.5px] text-ink-500">Closed. The seller may submit a new request.</span>}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          <Pager page={paged.page} pageCount={paged.pageCount} total={paged.total} pageSize={paged.pageSize} onPage={paged.setPage} unit="requests" />
        </Panel>
      )}

      {/* Decision dialog */}
      <Dialog open={!!decision} onOpenChange={(o) => { if (!o) setDecision(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {decision?.verdict === "approved" ? "Approve request" : decision?.verdict === "rejected" ? "Reject request" : "Request changes"}
            </DialogTitle>
            <DialogDescription>{decision?.req.title} — the note below is sent to the seller.</DialogDescription>
          </DialogHeader>
          <DialogBody>
            <Field>
              <Label htmlFor="dec-note">Note to seller</Label>
              <Textarea id="dec-note" rows={4} value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDecision(null)}>Cancel</Button>
            <Button
              variant={decision?.verdict === "approved" ? "gold" : decision?.verdict === "rejected" ? "destructive" : "default"}
              onClick={() => {
                if (!decision) return;
                if (note.trim().length < 10) { toast.error("Please add a note of at least 10 characters"); return; }
                const res = reviewRequest(decision.req.id, decision.verdict, note.trim());
                if (res.ok) toast.success(res.message); else toast.error(res.message);
                setDecision(null);
              }}
            >
              {decision?.verdict === "approved" ? "Approve request" : decision?.verdict === "rejected" ? "Reject request" : "Send back for changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Convert dialog */}
      <Dialog open={!!converting} onOpenChange={(o) => { if (!o) setConverting(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create scheduled auction</DialogTitle>
            <DialogDescription>Auction lots are created from this request using its title, description, pricing and preferred sale date.</DialogDescription>
          </DialogHeader>
          {converting && (
            <DialogBody className="space-y-3">
              <div className="rounded-lg border border-border bg-paper-50 p-4">
                <p className="text-[13.5px] font-semibold text-ink-900">{converting.title}</p>
                <p className="mt-1 text-[12px] text-ink-500">Starting {formatMoney(converting.startingPrice, currency)} · Reserve {converting.reservePrice > 0 ? formatMoney(converting.reservePrice, currency) : "none"} · Sale opens {formatDateTimeShort(converting.desiredStartAt)}</p>
              </div>
              <p className="text-[12.5px] leading-relaxed text-ink-600">The lot will be created as an <span className="font-semibold">Upcoming</span> auction and can be edited, featured or published from Auction Management.</p>
            </DialogBody>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setConverting(null)}>Cancel</Button>
            <Button
              variant="gold"
              onClick={() => {
                if (!converting) return;
                const res = convertRequestToAuction(converting.id);
                if (res.ok) toast.success(res.message, { description: "Find it under Auction Management → Upcoming." }); else toast.error(res.message);
                setConverting(null);
              }}
            >
              Create auction
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
