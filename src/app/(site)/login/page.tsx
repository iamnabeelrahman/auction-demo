"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight, BadgeCheck, Eye, EyeOff, Gavel, Lock, Mail, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { DEMO_ACCOUNTS_SHORT, DEMO_IDENTITIES, DEMO_PASSWORD_HINT, SITE } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input, Label, Field, FieldError } from "@/components/ui/input";
import { Avatar } from "@/components/shared/avatar";
import { Logo, LogoMark } from "@/components/shared/logo";
import { cn } from "@/lib/utils";
import { SmartImage } from "@/components/shared/smart-image";

const schema = z.object({
  email: z.string().min(1, "Enter your email").email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});
type FormValues = z.infer<typeof schema>;

const ROLE_HUES: Record<string, number> = { super_admin: 212, admin: 340, auction_manager: 160, seller: 30, bidder: 214 };
const ROLE_ICONS: Record<string, React.ElementType> = { super_admin: ShieldCheck, admin: BadgeCheck, auction_manager: Gavel, seller: Sparkles, bidder: Eye };

function LoginInner() {
  const router = useRouter();
  const search = useSearchParams();
  const next = search.get("next");
  const loginWithEmail = useAppStore((s) => s.loginWithEmail);
  const loginAs = useAppStore((s) => s.loginAs);
  const [showPassword, setShowPassword] = React.useState(false);
  const [pendingKey, setPendingKey] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { email: "", password: "" } });

  const destFor = (home: string) => {
    if (next && next.startsWith("/")) return next;
    return home;
  };

  const onSubmit = async (values: FormValues) => {
    await new Promise((r) => setTimeout(r, 350));
    const res = loginWithEmail(values.email, values.password);
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    toast.success(res.message);
    router.push(destFor(res.id ?? "/"));
  };

  const quickLogin = (key: string) => {
    setPendingKey(key);
    const res = loginAs(key);
    const ident = DEMO_IDENTITIES.find((d) => d.key === key)!;
    window.setTimeout(() => {
      if (res.ok) {
        toast.success(`Signed in as ${ident.name}`, { description: ident.roleLabel });
        router.push(destFor(ident.home));
      } else {
        toast.error(res.message);
        setPendingKey(null);
      }
    }, 320);
  };

  const fillAccount = (email: string) => {
    setValue("email", email, { shouldValidate: true });
    setValue("password", DEMO_PASSWORD_HINT, { shouldValidate: true });
  };

  return (
    <div className="grid min-h-[calc(100dvh-70px-36px)] lg:grid-cols-12">
      {/* ---------------------------------------------------------------- */}
      {/* Form side                                                         */}
      {/* ---------------------------------------------------------------- */}
      <div className="flex items-center justify-center bg-paper-50 px-4 py-14 sm:px-8 lg:col-span-6 xl:col-span-5">
        <div className="w-full max-w-md">
          <p className="eyebrow text-gold-700">Welcome back</p>
          <h1 className="mt-2 font-display text-[34px] font-semibold leading-tight tracking-tight text-ink-900">Sign in to bid, watch and settle</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Use a demo account below, or enter the credentials for any of the seeded personas.
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-4" noValidate>
            <Field>
              <Label htmlFor="email">Email address</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
                <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" className="pl-9" aria-invalid={!!errors.email} {...register("email")} />
              </div>
              <FieldError>{errors.email?.message}</FieldError>
            </Field>

            <Field>
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <button type="button" onClick={() => fillAccount("user@auctiondemo.com")} className="text-xs font-medium text-gold-700 hover:underline cursor-pointer">
                  Use demo password
                </button>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="pr-10 pl-9"
                  aria-invalid={!!errors.password}
                  {...register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-ink-400 hover:text-ink-700 cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
              <FieldError>{errors.password?.message}</FieldError>
            </Field>

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 text-[13px] text-ink-600">
                <input type="checkbox" defaultChecked className="size-4 accent-[#bd9142]" /> Remember me on this device
              </label>
              <Link href="/contact" className="text-[13px] font-medium text-gold-700 hover:underline">Need help?</Link>
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Signing in…" : "Sign in"} <ArrowRight />
            </Button>
          </form>

          <div className="mt-6 rounded-lg border border-dashed border-gold-300 bg-gold-50/70 p-4">
            <p className="flex items-center gap-2 text-[13px] font-semibold text-ink-900">
              <Sparkles className="size-4 text-gold-700" /> This is a frontend demonstration
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ink-600">
              No real authentication takes place. Passwords aren&apos;t verified against a server — any password of 6+ characters works
              with a listed demo email. Demo password: <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-ink-900">{DEMO_PASSWORD_HINT}</code>
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {DEMO_ACCOUNTS_SHORT.map((a) => (
                <button
                  key={a.email}
                  type="button"
                  onClick={() => fillAccount(a.email)}
                  className="rounded-sm border border-gold-300 bg-white px-2 py-1 text-[11px] font-medium text-ink-700 transition-colors hover:border-gold-500 hover:bg-gold-50 cursor-pointer"
                >
                  {a.email}
                </button>
              ))}
            </div>
          </div>

          <p className="mt-6 text-sm text-muted-foreground">
            New to Darbar Auctions?{" "}
            <Link href="/register" className="font-semibold text-gold-700 hover:underline">Create a bidder account</Link>
          </p>
        </div>
      </div>

      {/* ---------------------------------------------------------------- */}
      {/* Demo role selector                                                */}
      {/* ---------------------------------------------------------------- */}
      <div className="relative overflow-hidden bg-ink-950 px-4 py-14 text-paper-50 sm:px-10 lg:col-span-6 xl:col-span-7">
        <SmartImage src="/images/hero/hero-main.jpg" alt="" imgClassName="object-cover opacity-25" />
        <div className="absolute inset-0 bg-gradient-to-br from-ink-950/95 via-ink-950/85 to-ink-900/70" />
        <div className="absolute inset-0 surface-grid opacity-50" />

        <div className="relative mx-auto max-w-2xl">
          <div className="flex items-center justify-between">
            <Logo dark href="/" />
            <span className="hidden rounded-full border border-gold-500/40 bg-gold-500/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-300 sm:inline-flex">
              Demo role selector
            </span>
          </div>

          <h2 className="mt-10 font-display text-[30px] font-semibold leading-tight sm:text-[36px]">
            Step into any role.<br />
            <span className="italic text-gold-200">One click, no password.</span>
          </h2>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-ink-300">
            Each persona opens its own dashboard, navigation and permissions. Switch at any time from the floating demo pill
            in the corner of the screen.
          </p>

          <div className="mt-8 grid gap-3">
            {DEMO_IDENTITIES.map((ident) => {
              const Icon = ROLE_ICONS[ident.key] ?? Eye;
              const loading = pendingKey === ident.key;
              return (
                <button
                  key={ident.key}
                  type="button"
                  onClick={() => quickLogin(ident.key)}
                  disabled={pendingKey !== null}
                  className={cn(
                    "group flex items-center gap-4 rounded-lg border border-white/12 bg-white/[0.045] px-4 py-3.5 text-left backdrop-blur-sm transition-all cursor-pointer",
                    "hover:border-gold-500/60 hover:bg-white/[0.09] disabled:opacity-70",
                  )}
                >
                  <Avatar name={ident.name} hue={ROLE_HUES[ident.key]} size="lg" />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="text-[15px] font-semibold text-paper-50">{ident.name}</span>
                      <span className="inline-flex items-center gap-1 rounded-sm bg-gold-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-gold-300">
                        <Icon className="size-3" /> {ident.label}
                      </span>
                    </span>
                    <span className="mt-0.5 block truncate text-[12.5px] text-ink-300">{ident.blurb}</span>
                    <span className="mt-0.5 block truncate font-mono text-[11px] text-ink-400">{ident.email}</span>
                  </span>
                  <span className="hidden shrink-0 items-center gap-1 text-xs font-semibold text-gold-300 transition-transform group-hover:translate-x-0.5 sm:inline-flex">
                    {loading ? "Opening…" : "Sign in"} <ArrowRight className="size-4" />
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/10 pt-5 text-[12px] text-ink-400">
            <span className="flex items-center gap-1.5"><ShieldCheck className="size-3.5 text-gold-400" /> Simulated authentication only</span>
            <span className="flex items-center gap-1.5"><Gavel className="size-3.5 text-gold-400" /> Frontend prototype · no backend</span>
            <span className="hidden items-center gap-1.5 sm:flex"><LogoMark size={14} /> {SITE.name} · {SITE.tagline}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense fallback={<div className="flex min-h-[70vh] items-center justify-center text-sm text-muted-foreground">Loading sign-in…</div>}>
      <LoginInner />
    </React.Suspense>
  );
}
