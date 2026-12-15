"use client";

import * as React from "react";
import { Activity, Download, Globe, Search, ShieldCheck, X } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { FilterChips, MetricCard, Panel, Pager, downloadCsv, usePaged } from "@/components/dashboards/widgets";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatDateTimeShort } from "@/lib/utils";

export default function AuditLogsPage() {
  const logs = useAppStore((s) => s.auditLogs);
  const [moduleFilter, setModuleFilter] = React.useState("all");
  const [query, setQuery] = React.useState("");
  const [actorFilter, setActorFilter] = React.useState("all");

  const modules = React.useMemo(() => Array.from(new Set(logs.map((l) => l.module))).sort(), [logs]);
  const actors = React.useMemo(() => Array.from(new Set(logs.map((l) => l.actorName))).sort(), [logs]);
  const sorted = React.useMemo(() => [...logs].sort((a, b) => +new Date(b.at) - +new Date(a.at)), [logs]);
  const filtered = sorted.filter((l) => (moduleFilter === "all" || l.module === moduleFilter) && (actorFilter === "all" || l.actorName === actorFilter) && (!query.trim() || `${l.action} ${l.actorName} ${l.module} ${l.ip} ${l.target ?? ""}`.toLowerCase().includes(query.trim().toLowerCase())));
  const paged = usePaged(filtered, 12);

  const today = new Date().toDateString();
  const todaysCount = sorted.filter((l) => new Date(l.at).toDateString() === today).length;
  const uniqueActors = new Set(sorted.map((l) => l.actorId)).size;

  const exportCsv = () => {
    downloadCsv("darbar-audit-logs.csv", [
      ["Timestamp", "Actor", "Role", "Action", "Module", "Target", "IP address"],
      ...filtered.map((l) => [l.at, l.actorName, l.role, l.action, l.module, l.target ?? "", l.ip]),
    ]);
    toast.success("Audit log exported", { description: `${filtered.length} entries saved to your downloads.` });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Security"
        title="Audit logs"
        description="An immutable trail of every action taken by staff in the admin console — who did what, when and from where."
        actions={<Button variant="outline" size="sm" onClick={exportCsv}><Download /> Export CSV</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total entries" value={String(logs.length)} icon={Activity} accent="gold" hint="since platform launch" />
        <MetricCard label="Today" value={String(todaysCount)} icon={Activity} accent="green" hint="actions recorded" />
        <MetricCard label="Active actors" value={String(uniqueActors)} icon={ShieldCheck} accent="ink" hint="staff members with entries" />
        <MetricCard label="Modules tracked" value={String(modules.length)} icon={Globe} accent="ink" hint="across the console" />
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 xl:flex-row xl:items-center">
        <FilterChips value={moduleFilter} onChange={setModuleFilter} options={[{ value: "all", label: "All modules", count: logs.length }, ...modules.map((m) => ({ value: m, label: m, count: logs.filter((l) => l.module === m).length }))]} />
        <div className="relative flex-1 xl:max-w-[220px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search action, IP…" className="pl-9" aria-label="Search audit logs" />
          {query && <button onClick={() => setQuery("")} className="absolute top-1/2 right-2.5 -translate-y-1/2 text-ink-400 hover:text-ink-700 cursor-pointer" aria-label="Clear search"><X className="size-4" /></button>}
        </div>
        <Select value={actorFilter} onValueChange={setActorFilter}>
          <SelectTrigger className="xl:w-[190px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All staff</SelectItem>
            {actors.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <Panel padded={false}>
        {filtered.length === 0 ? (
          <div className="p-5"><EmptyState compact icon={<Activity />} title="No log entries match" description="Try a different module, actor or search term." /></div>
        ) : (
          <>
            <div className="overflow-x-auto scroll-thin">
              <table className="w-full min-w-[900px] text-sm">
                <thead>
                  <tr className="border-b border-border/70 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">
                    <th className="px-5 py-3">Timestamp</th>
                    <th className="px-3 py-3">User</th>
                    <th className="px-3 py-3">Action</th>
                    <th className="px-3 py-3">Module</th>
                    <th className="px-3 py-3">Target</th>
                    <th className="px-5 py-3 text-right">IP address</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.slice.map((l) => (
                    <tr key={l.id} className="border-b border-border/60 last:border-0 hover:bg-paper-50">
                      <td className="whitespace-nowrap px-5 py-3 text-[12px] text-ink-600">{formatDateTimeShort(l.at)}</td>
                      <td className="px-3 py-3">
                        <p className="text-[13px] font-semibold text-ink-900">{l.actorName}</p>
                        <p className="text-[11px] text-ink-400">{l.role}</p>
                      </td>
                      <td className="max-w-[340px] px-3 py-3 text-[12.5px] leading-snug text-ink-800">{l.action}</td>
                      <td className="px-3 py-3"><Badge variant="outline">{l.module}</Badge></td>
                      <td className="px-3 py-3 font-mono text-[11px] text-ink-400">{l.target ?? "—"}</td>
                      <td className="whitespace-nowrap px-5 py-3 text-right font-mono text-[12px] text-ink-600">{l.ip}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager page={paged.page} pageCount={paged.pageCount} total={paged.total} pageSize={paged.pageSize} onPage={paged.setPage} unit="log entries" />
          </>
        )}
      </Panel>
      <p className="text-center text-[11.5px] text-ink-400">Entries are appended automatically whenever an admin action is performed in this prototype. IP addresses are sample data.</p>
    </div>
  );
}
