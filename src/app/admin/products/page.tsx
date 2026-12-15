"use client";

import * as React from "react";
import { Archive, Boxes, CheckCircle2, Search, ShoppingBag, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { useCurrency } from "@/hooks/useData";
import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { FilterChips, MetricCard, Panel, Pager, usePaged } from "@/components/dashboards/widgets";
import { SmartImage } from "@/components/shared/smart-image";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ConfirmDialog } from "@/components/ui/dialog";
import { formatDate, formatMoney } from "@/lib/utils";
import type { Product } from "@/types";

export default function AdminProductsPage() {
  const products = useAppStore((s) => s.products);
  const sellers = useAppStore((s) => s.sellers);
  const categories = useAppStore((s) => s.categories);
  const setProductStatus = useAppStore((s) => s.setProductStatus);
  const deleteProduct = useAppStore((s) => s.deleteProduct);
  const currency = useCurrency();

  const [statusFilter, setStatusFilter] = React.useState<"all" | Product["status"]>("all");
  const [seller, setSeller] = React.useState("all");
  const [query, setQuery] = React.useState("");
  const [deleting, setDeleting] = React.useState<Product | null>(null);

  const filtered = React.useMemo(() => {
    return products
      .filter((p) => (statusFilter === "all" || p.status === statusFilter) && (seller === "all" || p.sellerId === seller) && (!query.trim() || `${p.title} ${p.ref}`.toLowerCase().includes(query.trim().toLowerCase())))
      .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  }, [products, statusFilter, seller, query]);
  const paged = usePaged(filtered, 8);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Saleroom"
        title="Product management"
        description="Inventory items added by sellers across the platform. Products are private to each seller until converted into auctions."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Products" value={String(products.length)} icon={Boxes} accent="gold" hint="in seller inventories" />
        <MetricCard label="Active" value={String(products.filter((p) => p.status === "active").length)} icon={CheckCircle2} accent="green" hint="ready to consign" />
        <MetricCard label="Drafts" value={String(products.filter((p) => p.status === "draft").length)} icon={ShoppingBag} accent="ink" hint="not yet submitted" />
        <MetricCard label="Indicative value" value={formatMoney(products.reduce((s, p) => s + p.estimate, 0), currency, { compact: true })} icon={Boxes} accent="gold" hint="sum of estimates" />
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 lg:flex-row lg:items-center">
        <FilterChips value={statusFilter} onChange={setStatusFilter} options={[
          { value: "all", label: "All", count: products.length },
          { value: "active", label: "Active", count: products.filter((p) => p.status === "active").length },
          { value: "draft", label: "Draft", count: products.filter((p) => p.status === "draft").length },
          { value: "archived", label: "Archived", count: products.filter((p) => p.status === "archived").length },
        ]} />
        <div className="relative flex-1 lg:max-w-[220px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products…" className="pl-9" aria-label="Search products" />
          {query && <button onClick={() => setQuery("")} className="absolute top-1/2 right-2.5 -translate-y-1/2 text-ink-400 hover:text-ink-700 cursor-pointer" aria-label="Clear search"><X className="size-4" /></button>}
        </div>
        <Select value={seller} onValueChange={setSeller}>
          <SelectTrigger className="lg:w-[210px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All sellers</SelectItem>
            {sellers.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <Panel padded={false}>
        {filtered.length === 0 ? (
          <div className="p-5"><EmptyState compact icon={<Boxes />} title="No products match" description="Try another seller or status." /></div>
        ) : (
          <>
            <div className="overflow-x-auto scroll-thin">
              <table className="w-full min-w-[900px] text-sm">
                <thead>
                  <tr className="border-b border-border/70 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">
                    <th className="px-5 py-3">Product</th>
                    <th className="px-3 py-3">Seller</th>
                    <th className="px-3 py-3">Category</th>
                    <th className="px-3 py-3 text-right">Estimate</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Added</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.slice.map((p) => (
                    <tr key={p.id} className="border-b border-border/60 last:border-0 hover:bg-paper-50">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <span className="relative block h-11 w-14 shrink-0 overflow-hidden rounded-md bg-ink-900"><SmartImage src={p.images[0]} alt="" /></span>
                          <span className="min-w-0">
                            <span className="block max-w-[220px] truncate text-[13px] font-semibold text-ink-900">{p.title}</span>
                            <span className="block text-[11.5px] text-ink-400">{p.ref} · {p.condition}</span>
                          </span>
                        </div>
                      </td>
                      <td className="max-w-[150px] truncate px-3 py-3 text-[12.5px] text-ink-700">{sellers.find((s) => s.id === p.sellerId)?.name ?? "—"}</td>
                      <td className="px-3 py-3 text-[12.5px] text-ink-600">{categories.find((c) => c.id === p.categoryId)?.name ?? "—"}</td>
                      <td className="tnum px-3 py-3 text-right font-semibold text-ink-900">{formatMoney(p.estimate, currency)}</td>
                      <td className="px-3 py-3"><Badge variant={p.status === "active" ? "success" : p.status === "draft" ? "warning" : "muted"}><StatusBadgeHidden status={p.status} /></Badge></td>
                      <td className="px-3 py-3 text-[12px] text-ink-500">{formatDate(p.createdAt)}</td>
                      <td className="px-5 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {p.status !== "archived" ? (
                            <Button size="sm" variant="outline" onClick={() => { setProductStatus(p.id, "archived"); toast.success(`${p.title} archived`); }}><Archive className="size-3.5" /> Archive</Button>
                          ) : (
                            <Button size="sm" variant="outline" onClick={() => { setProductStatus(p.id, "active"); toast.success(`${p.title} restored to active`); }}><CheckCircle2 className="size-3.5" /> Restore</Button>
                          )}
                          <Button size="icon-sm" variant="ghost" onClick={() => setDeleting(p)} aria-label={`Delete ${p.title}`}><Trash2 className="size-4" /></Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager page={paged.page} pageCount={paged.pageCount} total={paged.total} pageSize={paged.pageSize} onPage={paged.setPage} unit="products" />
          </>
        )}
      </Panel>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => { if (!o) setDeleting(null); }}
        title={`Delete “${deleting?.title}”?`}
        description="The product will be permanently removed from the seller's inventory."
        confirmLabel="Delete product"
        destructive
        onConfirm={() => { if (deleting) { const r = deleteProduct(deleting.id); if (r.ok) toast.success(r.message); else toast.error(r.message); setDeleting(null); } }}
      />
    </div>
  );
}

function StatusBadgeHidden({ status }: { status: Product["status"] }) {
  return <span className="capitalize">{status}</span>;
}
