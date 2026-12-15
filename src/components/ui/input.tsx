import * as React from "react";
import { cn } from "@/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "flex h-10 w-full min-w-0 rounded-md border border-input bg-white px-3 py-2 text-sm text-ink-900 shadow-xs transition-[border-color,box-shadow] outline-none placeholder:text-ink-400",
        "focus-visible:border-gold-500 focus-visible:ring-2 focus-visible:ring-gold-500/25",
        "disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-paper-100",
        "aria-invalid:border-destructive aria-invalid:ring-destructive/15",
        "file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-ink-700",
        className,
      )}
      {...props}
    />
  );
}

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex min-h-24 w-full rounded-md border border-input bg-white px-3 py-2 text-sm text-ink-900 shadow-xs transition-[border-color,box-shadow] outline-none placeholder:text-ink-400",
        "focus-visible:border-gold-500 focus-visible:ring-2 focus-visible:ring-gold-500/25",
        "disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive",
        className,
      )}
      {...props}
    />
  );
}

function Label({ className, ...props }: React.ComponentProps<"label">) {
  return (
    <label
      data-slot="label"
      className={cn("flex items-center gap-2 text-[13px] font-medium leading-none text-ink-800 select-none", className)}
      {...props}
    />
  );
}

function FieldError({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return <p className="text-xs font-medium text-destructive">{children}</p>;
}

function FieldHint({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return <p className="text-xs text-ink-500">{children}</p>;
}

function Field({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="field" className={cn("flex flex-col gap-1.5", className)} {...props} />;
}

export { Input, Textarea, Label, Field, FieldError, FieldHint };
