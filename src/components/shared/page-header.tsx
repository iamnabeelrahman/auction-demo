import * as React from "react";
import { cn } from "@/lib/utils";

export function PageHeader({
  title, description, eyebrow, actions, className, children,
}: {
  title: string;
  description?: string;
  eyebrow?: string;
  actions?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={cn("flex flex-col gap-4 pb-6 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow mb-1.5 text-gold-700">{eyebrow}</p>}
        <h1 className="font-display text-[26px] font-semibold leading-tight tracking-tight text-ink-900 sm:text-[30px]">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">{description}</p>}
        {children}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({
  icon, title, description, action, className, compact,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center rounded-lg border border-dashed border-ink-200 bg-paper-50 px-6 text-center", compact ? "py-8" : "py-14", className)}>
      {icon && (
        <div className="mb-3 flex size-11 items-center justify-center rounded-full border border-gold-200 bg-gold-50 text-gold-700 [&_svg]:size-5">
          {icon}
        </div>
      )}
      <p className="text-[15px] font-semibold text-ink-900">{title}</p>
      {description && <p className="mt-1 max-w-sm text-[13px] leading-relaxed text-muted-foreground">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function StatDelta({ value, className }: { value: number; className?: string }) {
  const positive = value >= 0;
  return (
    <span className={cn("inline-flex items-center gap-0.5 text-xs font-semibold", positive ? "text-[#17603c]" : "text-[#a3241c]", className)}>
      {positive ? "▲" : "▼"} {Math.abs(value).toFixed(1)}%
    </span>
  );
}

export function SectionHeading({ eyebrow, title, description, action, className, dark }: {
  eyebrow?: string; title: string; description?: string; action?: React.ReactNode; className?: string; dark?: boolean;
}) {
  return (
    <div className={cn("mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div>
        {eyebrow && <p className={cn("eyebrow mb-2", dark ? "text-gold-400" : "text-gold-700")}>{eyebrow}</p>}
        <h2 className={cn("font-display text-[26px] font-semibold leading-tight tracking-tight sm:text-[32px]", dark ? "text-paper-50" : "text-ink-900")}>{title}</h2>
        {description && <p className={cn("mt-2 max-w-xl text-sm leading-relaxed", dark ? "text-ink-300" : "text-muted-foreground")}>{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
