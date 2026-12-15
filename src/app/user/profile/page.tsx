"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { BadgeCheck, Camera, KeyRound, MapPin, ShieldCheck, User as UserIcon } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { useCurrentActor } from "@/hooks/useSession";
import { PageHeader } from "@/components/shared/page-header";
import { Panel } from "@/components/dashboards/widgets";
import { Avatar } from "@/components/shared/avatar";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Label, Field, FieldError, FieldHint } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { INDIAN_STATES, POPULAR_CITIES } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

const profileSchema = z.object({
  name: z.string().min(2, "Enter your full name").max(60),
  email: z.string().email("Enter a valid email address"),
  phone: z.string().regex(/^(\+91[\s-]?)?[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  city: z.string().min(2, "Select your city"),
  state: z.string().min(2, "Select your state"),
  address: z.string().max(220).optional(),
  bio: z.string().max(300).optional(),
});
type ProfileForm = z.infer<typeof profileSchema>;

const passwordSchema = z.object({
  current: z.string().min(1, "Enter your current password"),
  next: z.string().min(8, "Use at least 8 characters").regex(/[A-Z]/, "Add an uppercase letter").regex(/[0-9]/, "Add a number"),
  confirm: z.string(),
}).refine((d) => d.next === d.confirm, { message: "Passwords do not match", path: ["confirm"] });
type PasswordForm = z.infer<typeof passwordSchema>;

export default function ProfilePage() {
  const actor = useCurrentActor();
  const user = actor.user;
  const updateUser = useAppStore((s) => s.updateUser);
  const [pwOpen, setPwOpen] = React.useState(false);
  const [pwDone, setPwDone] = React.useState<string | null>(null);
  const fileRef = React.useRef<HTMLInputElement>(null);

  const { register, handleSubmit, reset, setValue, watch, formState: { errors, isDirty, isSubmitting } } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name ?? "", email: user?.email ?? "", phone: user?.phone ?? "", city: user?.city ?? "",
      state: user?.state ?? "", address: user?.address ?? "", bio: user?.bio ?? "",
    },
  });
  const city = watch("city");
  const state = watch("state");

  React.useEffect(() => {
    if (user) reset({ name: user.name, email: user.email, phone: user.phone, city: user.city, state: user.state, address: user.address ?? "", bio: user.bio ?? "" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const onSubmit = async (v: ProfileForm) => {
    if (!user) return;
    await new Promise((r) => setTimeout(r, 350));
    const res = updateUser(user.id, { name: v.name, email: v.email, phone: v.phone, city: v.city, state: v.state, address: v.address, bio: v.bio });
    if (res.ok) { toast.success(res.message); reset(v); } else toast.error(res.message);
  };

  const pwForm = useForm<PasswordForm>({ resolver: zodResolver(passwordSchema), defaultValues: { current: "", next: "", confirm: "" } });
  const nextPw = pwForm.watch("next") ?? "";
  const strength = [nextPw.length >= 8, /[A-Z]/.test(nextPw), /[0-9]/.test(nextPw), /[^A-Za-z0-9]/.test(nextPw)].filter(Boolean).length;

  const onPwSubmit = async (v: PasswordForm) => {
    await new Promise((r) => setTimeout(r, 400));
    setPwDone(v.next);
    toast.success("Password updated", { description: "Use your new password next time you sign in." });
    pwForm.reset();
    setPwOpen(false);
  };

  if (!user) return null;

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Account" title="My profile" description="Keep your contact and delivery details current — they are used on invoices and shipping labels." />

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Identity card */}
        <div className="space-y-6 xl:col-span-4">
          <Panel>
            <div className="flex flex-col items-center text-center">
              <div className="relative">
                <Avatar name={user.name} hue={user.hue} size="xl" />
                <button
                  onClick={() => fileRef.current?.click()}
                  className="absolute -right-1 -bottom-1 flex size-8 items-center justify-center rounded-full border-2 border-white bg-ink-900 text-paper-50 shadow-md transition-colors hover:bg-gold-600 cursor-pointer"
                  aria-label="Change avatar"
                >
                  <Camera className="size-3.5" />
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) toast.success("Avatar updated", { description: `${f.name} selected. In this prototype avatars use your initials and a colour accent.` });
                    e.target.value = "";
                  }}
                />
              </div>
              <h2 className="mt-4 font-display text-[22px] font-semibold text-ink-900">{user.name}</h2>
              <p className="text-[13px] text-ink-500">{user.email}</p>
              <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                <Badge variant="gold"><BadgeCheck className="size-3" /> KYC verified</Badge>
                <Badge variant="outline">Bidder since {formatDate(user.joinedAt)}</Badge>
              </div>
            </div>
            <dl className="mt-6 space-y-3 border-t border-border/70 pt-5 text-[13px]">
              <div className="flex items-center justify-between gap-3"><dt className="text-ink-500">Bidder ID</dt><dd className="font-mono text-[12px] font-semibold text-ink-900">{user.id.toUpperCase()}</dd></div>
              <div className="flex items-center justify-between gap-3"><dt className="text-ink-500">Mobile</dt><dd className="font-medium text-ink-900">{user.phone}</dd></div>
              <div className="flex items-center justify-between gap-3"><dt className="text-ink-500">Location</dt><dd className="flex items-center gap-1 font-medium text-ink-900"><MapPin className="size-3.5 text-gold-700" /> {user.city}, {user.state}</dd></div>
              <div className="flex items-center justify-between gap-3"><dt className="text-ink-500">Account status</dt><dd><Badge variant="success">Active</Badge></dd></div>
            </dl>
          </Panel>

          <Panel>
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 size-5 shrink-0 text-gold-700" />
              <div>
                <p className="text-[14px] font-semibold text-ink-900">Security</p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">
                  {pwDone ? "Your password was last changed just now." : "Your password was last changed 3 months ago. We recommend rotating it regularly."}
                </p>
                <Button variant="outline" size="sm" className="mt-3" onClick={() => setPwOpen(true)}><KeyRound className="size-3.5" /> Change password</Button>
              </div>
            </div>
          </Panel>
        </div>

        {/* Edit form */}
        <div className="xl:col-span-8">
          <Panel title="Personal details" description="Your name and email appear on bids, invoices and sale records.">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <Label htmlFor="p-name">Full name</Label>
                  <Input id="p-name" aria-invalid={!!errors.name} {...register("name")} />
                  <FieldError>{errors.name?.message}</FieldError>
                </Field>
                <Field>
                  <Label htmlFor="p-email">Email address</Label>
                  <Input id="p-email" type="email" aria-invalid={!!errors.email} {...register("email")} />
                  <FieldError>{errors.email?.message}</FieldError>
                </Field>
                <Field>
                  <Label htmlFor="p-phone">Mobile number</Label>
                  <Input id="p-phone" placeholder="+91 98xxx xxxxx" aria-invalid={!!errors.phone} {...register("phone")} />
                  <FieldError>{errors.phone?.message}</FieldError>
                </Field>
                <div className="grid grid-cols-2 gap-4">
                  <Field>
                    <Label>City</Label>
                    <Select value={city} onValueChange={(v) => setValue("city", v, { shouldValidate: true, shouldDirty: true })}>
                      <SelectTrigger><SelectValue placeholder="City" /></SelectTrigger>
                      <SelectContent>
                        {POPULAR_CITIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <FieldError>{errors.city?.message}</FieldError>
                  </Field>
                  <Field>
                    <Label>State</Label>
                    <Select value={state} onValueChange={(v) => setValue("state", v, { shouldValidate: true, shouldDirty: true })}>
                      <SelectTrigger><SelectValue placeholder="State" /></SelectTrigger>
                      <SelectContent>
                        {INDIAN_STATES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <FieldError>{errors.state?.message}</FieldError>
                  </Field>
                </div>
              </div>
              <Field>
                <Label htmlFor="p-address">Delivery address</Label>
                <Input id="p-address" placeholder="Flat / house, building, street, area" {...register("address")} />
                <FieldError>{errors.address?.message}</FieldError>
              </Field>
              <Field>
                <Label htmlFor="p-bio">About you <span className="font-normal text-ink-400">(optional)</span></Label>
                <Textarea id="p-bio" rows={3} placeholder="Tell sellers and our specialists about your collecting interests…" {...register("bio")} />
                <FieldError>{errors.bio?.message}</FieldError>
              </Field>
              <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-5">
                <Button type="submit" disabled={isSubmitting || !isDirty}>{isSubmitting ? "Saving…" : "Save changes"}</Button>
                <Button type="button" variant="outline" disabled={!isDirty} onClick={() => reset()}>Discard</Button>
                {isDirty && <span className="text-[12px] text-gold-700">You have unsaved changes</span>}
              </div>
            </form>
          </Panel>

          <Panel className="mt-6" title="KYC & verification" description="Required to bid above ₹10,00,000 and to receive high-value lots.">
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { icon: UserIcon, t: "Identity", d: "PAN & Aadhaar verified", ok: true },
                { icon: MapPin, t: "Address", d: "Utility bill on file", ok: true },
                { icon: BadgeCheck, t: "Bank account", d: "Refunds mapped", ok: true },
              ].map((k) => (
                <div key={k.t} className="rounded-lg border border-[#bfdfca] bg-[#eef8f1]/60 p-4">
                  <div className="flex items-center justify-between">
                    <k.icon className="size-4 text-[#17603c]" />
                    <Badge variant="success">Verified</Badge>
                  </div>
                  <p className="mt-2 text-[13px] font-semibold text-ink-900">{k.t}</p>
                  <p className="text-[12px] text-ink-500">{k.d}</p>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </div>

      {/* Password dialog */}
      <Dialog open={pwOpen} onOpenChange={setPwOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Change password</DialogTitle>
            <DialogDescription>Choose a strong password of at least 8 characters.</DialogDescription>
          </DialogHeader>
          <form onSubmit={pwForm.handleSubmit(onPwSubmit)} noValidate>
            <DialogBody className="space-y-4">
              <Field>
                <Label htmlFor="pw-current">Current password</Label>
                <Input id="pw-current" type="password" autoComplete="current-password" aria-invalid={!!pwForm.formState.errors.current} {...pwForm.register("current")} />
                <FieldError>{pwForm.formState.errors.current?.message}</FieldError>
              </Field>
              <Field>
                <Label htmlFor="pw-next">New password</Label>
                <Input id="pw-next" type="password" autoComplete="new-password" aria-invalid={!!pwForm.formState.errors.next} {...pwForm.register("next")} />
                <FieldError>{pwForm.formState.errors.next?.message}</FieldError>
                <div className="mt-2 flex gap-1" aria-hidden>
                  {[0, 1, 2, 3].map((i) => (
                    <span key={i} className={`h-1 flex-1 rounded-full ${i < strength ? (strength <= 2 ? "bg-[#c2281f]" : strength === 3 ? "bg-gold-500" : "bg-[#1e7a4e]") : "bg-paper-300"}`} />
                  ))}
                </div>
                <FieldHint>Use 8+ characters with an uppercase letter and a number.</FieldHint>
              </Field>
              <Field>
                <Label htmlFor="pw-confirm">Confirm new password</Label>
                <Input id="pw-confirm" type="password" autoComplete="new-password" aria-invalid={!!pwForm.formState.errors.confirm} {...pwForm.register("confirm")} />
                <FieldError>{pwForm.formState.errors.confirm?.message}</FieldError>
              </Field>
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setPwOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={pwForm.formState.isSubmitting}>{pwForm.formState.isSubmitting ? "Updating…" : "Update password"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
