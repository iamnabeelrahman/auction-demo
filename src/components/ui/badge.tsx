import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 text-[11px] font-semibold tracking-wide whitespace-nowrap [&_svg]:size-3 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "border-ink-200 bg-ink-50 text-ink-800",
        gold: "border-gold-300 bg-gold-50 text-gold-800",
        live: "border-[#f3c2bd] bg-[#fdf1ef] text-[#a3241c]",
        success: "border-[#bfdfca] bg-[#eef8f1] text-[#17603c]",
        warning: "border-[#ecd3a4] bg-[#fbf3e2] text-[#85520d]",
        info: "border-[#c1d8ee] bg-[#eef5fc] text-[#1a4f82]",
        muted: "border-paper-300 bg-paper-100 text-ink-500",
        outline: "border-ink-200 bg-transparent text-ink-700",
        dark: "border-white/10 bg-white/8 text-ink-100",
        destructive: "border-[#f3c2bd] bg-[#fdf1ef] text-[#a3241c]",
      },
      size: {
        default: "h-[22px]",
        lg: "h-7 px-2.5 text-xs",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface BadgeProps extends React.ComponentProps<"span">, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, size, ...props }: BadgeProps) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant, size }), className)} {...props} />;
}

const STATUS_VARIANT: Record<string, NonNullable<VariantProps<typeof badgeVariants>["variant"]>> = {
  live: "live", upcoming: "info", ended: "muted", draft: "warning", paused: "warning", cancelled: "destructive",
  sold: "success", unsold: "muted", active: "success", suspended: "destructive", pending: "warning", inactive: "muted",
  verified: "success", rejected: "destructive", completed: "success", failed: "destructive", refunded: "muted",
  leading: "success", outbid: "warning", won: "gold", lost: "muted", retracted: "muted",
  pending_payment: "warning", paid: "success", processing: "info", shipped: "info", delivered: "success",
  open: "live", under_review: "info", escalated: "warning", resolved: "success",
  published: "success", hidden: "muted", archived: "muted", approved: "success", changes_requested: "warning",
  high: "destructive", medium: "warning", low: "muted", in_progress: "info",
};

export function humanizeStatus(status: string) {
  return status
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function StatusBadge({ status, className, pulse }: { status: string; className?: string; pulse?: boolean }) {
  const variant = STATUS_VARIANT[status] ?? "default";
  return (
    <Badge variant={variant} className={className}>
      {status === "live" && (
        <span className={cn("size-1.5 rounded-full bg-[#c2281f]", pulse && "animate-[pulse-dot_1.8s_ease-in-out_infinite]")} />
      )}
      {humanizeStatus(status)}
    </Badge>
  );
}

export { Badge, badgeVariants };
