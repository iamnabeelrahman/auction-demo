"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight, BadgeCheck, Eye, EyeOff, Lock, Mail, Phone, User as UserIcon, MapPin } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { INDIAN_STATES, POPULAR_CITIES } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input, Label, Field, FieldError, FieldHint } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/misc";
import { SmartImage } from "@/components/shared/smart-image";

const schema = z
  .object({
    name: z.string().min(2, "Enter your full name").max(80),
    email: z.string().min(1, "Enter your email").email("Enter a valid email address"),
    phone: z.string().regex(/^[6-9]\d{9}$/, "Enter a 10-digit Indian mobile number"),
    city: z.string().min(2, "Select or enter your city"),
    state: z.string().min(2, "Select your state"),
    password: z.string().min(8, "Use at least 8 characters").regex(/[A-Za-z]/, "Include a letter").regex(/\d/, "Include a number"),
    confirm: z.string(),
    terms: z.literal(true, { message: "Please accept the Conditions of Sale" }),
  })
  .refine((v) => v.password === v.confirm, { message: "Passwords do not match", path: ["confirm"] });

type FormValues = z.infer<typeof schema>;

export default function RegisterPage() {
  const router = useRouter();
  const registerBidder = useAppStore((s) => s.registerBidder);
  const [showPw, setShowPw] = React.useState(false);
  const [cityOpen, setCityOpen] = React.useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", phone: "", city: "", state: "", password: "", confirm: "", terms: undefined as unknown as true },
  });

  const state = watch("state");
  const city = watch("city");
  const terms = watch("terms");
  const password = watch("password") ?? "";

  const strength = React.useMemo(() => {
    let s = 0;
    if (password.length >= 8) s++;
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) s++;
    if (/\d/.test(password)) s++;
    if (/[^A-Za-z0-9]/.test(password)) s++;
    return s;
  }, [password]);

  const onSubmit = async (values: FormValues) => {
    await new Promise((r) => setTimeout(r, 450));
    const res = registerBidder({ name: values.name.trim(), email: values.email.trim(), phone: `+91 ${values.phone.slice(0, 5)} ${values.phone.slice(5)}`, city: values.city, state: values.state, password: values.password });
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    toast.success("Account created", { description: "You're signed in — welcome to the saleroom." });
    router.push("/user");
  };

  return (
    <div className="grid lg:grid-cols-12">
      {/* Form */}
      <div className="bg-paper-50 px-4 py-14 sm:px-8 lg:col-span-7 xl:col-span-7">
        <div className="mx-auto w-full max-w-xl">
          <p className="eyebrow text-gold-700">New bidder registration</p>
          <h1 className="mt-2 font-display text-[34px] font-semibold leading-tight tracking-tight text-ink-900">Create your bidding account</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Register in under a minute. This demo stores your account locally in the browser so you can bid, watch and win lots immediately.
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <Label htmlFor="name">Full name</Label>
                <div className="relative">
                  <UserIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
                  <Input id="name" placeholder="e.g. Ananya Sharma" className="pl-9" aria-invalid={!!errors.name} {...register("name")} />
                </div>
                <FieldError>{errors.name?.message}</FieldError>
              </Field>
              <Field>
                <Label htmlFor="phone">Mobile number</Label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
                  <span className="pointer-events-none absolute top-1/2 left-9 -translate-y-1/2 text-sm text-ink-400">+91</span>
                  <Input id="phone" inputMode="numeric" maxLength={10} placeholder="98765 43210" className="pl-[52px]" aria-invalid={!!errors.phone} {...register("phone")} />
                </div>
                <FieldError>{errors.phone?.message}</FieldError>
              </Field>
            </div>

            <Field>
              <Label htmlFor="email">Email address</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
                <Input id="email" type="email" placeholder="you@example.com" className="pl-9" aria-invalid={!!errors.email} {...register("email")} />
              </div>
              <FieldError>{errors.email?.message}</FieldError>
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <Label>City</Label>
                <Select
                  open={cityOpen}
                  onOpenChange={setCityOpen}
                  value={city}
                  onValueChange={(v) => {
                    setCityOpen(false);
                    setValue("city", v, { shouldValidate: true });
                  }}
                >
                  <SelectTrigger aria-invalid={!!errors.city}>
                    <SelectValue placeholder="Select your city" />
                  </SelectTrigger>
                  <SelectContent>
                    {POPULAR_CITIES.map((c) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.city && <FieldError>{errors.city.message}</FieldError>}
              </Field>
              <Field>
                <Label>State</Label>
                <Select value={state} onValueChange={(v) => setValue("state", v, { shouldValidate: true })}>
                  <SelectTrigger aria-invalid={!!errors.state}>
                    <SelectValue placeholder="Select your state" />
                  </SelectTrigger>
                  <SelectContent>
                    {INDIAN_STATES.map((s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.state && <FieldError>{errors.state.message}</FieldError>}
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
                  <Input id="password" type={showPw ? "text" : "password"} placeholder="Min. 8 characters" className="pr-10 pl-9" aria-invalid={!!errors.password} {...register("password")} />
                  <button type="button" onClick={() => setShowPw((v) => !v)} className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-ink-400 hover:text-ink-700 cursor-pointer" aria-label={showPw ? "Hide password" : "Show password"}>
                    {showPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                <div className="mt-1 flex items-center gap-1.5" aria-hidden>
                  {[0, 1, 2, 3].map((i) => (
                    <span key={i} className={`h-1 flex-1 rounded-full transition-colors ${i < strength ? (strength <= 2 ? "bg-[#c98650]" : "bg-[#1e7a4e]") : "bg-paper-300"}`} />
                  ))}
                  <span className="ml-1 w-14 text-right text-[10px] font-medium text-ink-500">{strength <= 1 ? "Weak" : strength === 2 ? "Fair" : strength === 3 ? "Good" : "Strong"}</span>
                </div>
                <FieldError>{errors.password?.message}</FieldError>
              </Field>
              <Field>
                <Label htmlFor="confirm">Confirm password</Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
                  <Input id="confirm" type={showPw ? "text" : "password"} placeholder="Re-enter password" className="pl-9" aria-invalid={!!errors.confirm} {...register("confirm")} />
                </div>
                <FieldError>{errors.confirm?.message}</FieldError>
              </Field>
            </div>

            <div className="rounded-md border border-border bg-white p-4">
              <label className="flex items-start gap-3 text-[13px] leading-relaxed text-ink-700">
                <Checkbox
                  checked={terms === true}
                  onCheckedChange={(v) => setValue("terms", (v === true) as true, { shouldValidate: true })}
                  className="mt-0.5"
                  aria-label="Accept conditions"
                />
                <span>
                  I have read and agree to the <Link href="/terms" className="font-medium text-gold-700 underline underline-offset-2">Conditions of Sale</Link> and{" "}
                  <Link href="/privacy" className="font-medium text-gold-700 underline underline-offset-2">Privacy Policy</Link>, and I confirm I am 18 years or older.
                </span>
              </label>
              {errors.terms && <p className="mt-1.5 text-xs font-medium text-destructive">{errors.terms.message}</p>}
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Creating your account…" : "Create account"} <ArrowRight />
            </Button>
            <FieldHint>By registering you&apos;ll be asked to complete KYC before your bidding limit is increased.</FieldHint>
          </form>

          <p className="mt-6 text-sm text-muted-foreground">
            Already registered? <Link href="/login" className="font-semibold text-gold-700 hover:underline">Sign in instead</Link>
          </p>
        </div>
      </div>

      {/* Side panel */}
      <div className="relative hidden overflow-hidden bg-ink-950 text-paper-50 lg:col-span-5 lg:block">
        <SmartImage src="/images/auctions/watch-royal-oak.jpg" alt="Luxury chronograph watch on display" imgClassName="object-cover opacity-40" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/70 to-ink-950/30" />
        <div className="absolute inset-0 flex flex-col justify-end p-10 xl:p-14">
          <p className="eyebrow text-gold-400">Why register</p>
          <h2 className="mt-2 font-display text-[30px] font-semibold leading-tight">Your seat at every sale.</h2>
          <ul className="mt-6 space-y-4 text-sm">
            {[
              ["Bid on verified lots", "Every lot is catalogued, photographed and reviewed by a specialist before publication."],
              ["Track what matters", "Watchlist, outbid alerts and closing reminders keep you ahead of the room."],
              ["Settle with confidence", "Escrow-protected payments and insured delivery, pan-India."],
            ].map(([t, d]) => (
              <li key={t} className="flex gap-3">
                <BadgeCheck className="mt-0.5 size-5 shrink-0 text-gold-400" />
                <span>
                  <span className="block font-semibold text-paper-50">{t}</span>
                  <span className="mt-0.5 block text-[13px] leading-relaxed text-ink-300">{d}</span>
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex items-center gap-2 border-t border-white/10 pt-5 text-[12px] text-ink-400">
            <MapPin className="size-3.5 text-gold-400" /> Concierge desk · Mumbai · Mon–Sat
          </div>
        </div>
      </div>
    </div>
  );
}
