"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { BadgeCheck, Building2, Clock3, Landmark, MapPin, Star } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { useCurrentActor } from "@/hooks/useSession";
import { PageHeader } from "@/components/shared/page-header";
import { Panel } from "@/components/dashboards/widgets";
import { Avatar } from "@/components/shared/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Label, Field, FieldError } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { INDIAN_STATES, POPULAR_CITIES } from "@/lib/constants";
import { formatDate } from "@/lib/utils";

const schema = z.object({
  name: z.string().min(2, "Enter the business name"),
  ownerName: z.string().min(2, "Enter the owner's name"),
  email: z.string().email("Enter a valid email"),
  phone: z.string().regex(/^(\+91[\s-]?)?[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  city: z.string().min(2, "Choose a city"),
  state: z.string().min(2, "Choose a state"),
  specialisation: z.string().min(2, "Enter your specialisation"),
  about: z.string().min(20, "Tell buyers about your gallery (at least 20 characters)").max(600),
  gstin: z.string().regex(/^[0-9A-Z]{15}$/, "GSTIN should be 15 characters, e.g. 27ABCDE1234F1Z5"),
  pan: z.string().regex(/^[A-Z]{5}[0-9]{4}[A-Z]$/, "PAN should look like ABCDE1234F"),
  bankAccount: z.string().min(6, "Enter your settlement account (masked)"),
});
type Form = z.infer<typeof schema>;

export default function SellerProfilePage() {
  const actor = useCurrentActor();
  const seller = actor.seller;
  const updateSeller = useAppStore((s) => s.updateSeller);

  const { register, handleSubmit, reset, setValue, watch, formState: { errors, isDirty, isSubmitting } } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: seller
      ? { name: seller.name, ownerName: seller.ownerName, email: seller.email, phone: seller.phone, city: seller.city, state: seller.state, specialisation: seller.specialisation, about: seller.about, gstin: seller.gstin, pan: seller.pan, bankAccount: seller.bankAccount }
      : undefined,
  });

  React.useEffect(() => {
    if (seller) reset({ name: seller.name, ownerName: seller.ownerName, email: seller.email, phone: seller.phone, city: seller.city, state: seller.state, specialisation: seller.specialisation, about: seller.about, gstin: seller.gstin, pan: seller.pan, bankAccount: seller.bankAccount });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seller?.id]);

  if (!seller) return null;
  const city = watch("city");
  const state = watch("state");

  const onSubmit = async (v: Form) => {
    await new Promise((r) => setTimeout(r, 350));
    const res = updateSeller(seller.id, { ...v, gstin: v.gstin.toUpperCase(), pan: v.pan.toUpperCase() });
    if (res.ok) { toast.success(res.message); reset(v); } else toast.error(res.message);
  };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Seller profile" title="Gallery & business profile" description="This information appears on your lot pages and invoices." />

      <div className="grid gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-4">
          <Panel>
            <div className="flex flex-col items-center text-center">
              <Avatar name={seller.name} hue={seller.hue} size="xl" />
              <h2 className="mt-4 font-display text-[22px] font-semibold text-ink-900">{seller.name}</h2>
              <p className="text-[13px] text-ink-500">{seller.specialisation}</p>
              <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                <Badge variant={seller.verification === "verified" ? "success" : seller.verification === "pending" ? "warning" : "destructive"}>
                  <BadgeCheck className="size-3" /> {seller.verification}
                </Badge>
                <Badge variant="gold"><Star className="size-3 fill-current" /> {seller.rating.toFixed(1)} rating</Badge>
              </div>
            </div>
            <dl className="mt-6 space-y-3 border-t border-border/70 pt-5 text-[13px]">
              <div className="flex items-center justify-between gap-3"><dt className="text-ink-500">Seller ID</dt><dd className="font-mono text-[12px] font-semibold text-ink-900">{seller.id.toUpperCase()}</dd></div>
              <div className="flex items-center justify-between gap-3"><dt className="text-ink-500">Member since</dt><dd className="font-medium text-ink-900">{formatDate(seller.joinedAt)}</dd></div>
              <div className="flex items-center justify-between gap-3"><dt className="text-ink-500">Location</dt><dd className="flex items-center gap-1 font-medium text-ink-900"><MapPin className="size-3.5 text-gold-700" /> {seller.city}, {seller.state}</dd></div>
              <div className="flex items-center justify-between gap-3"><dt className="text-ink-500">Commission</dt><dd className="font-semibold text-ink-900">{seller.commissionRate}%</dd></div>
            </dl>
          </Panel>
          <Panel title="Why verification matters">
            <ul className="space-y-3 text-[12.5px] leading-relaxed text-ink-600">
              <li className="flex gap-2"><BadgeCheck className="mt-0.5 size-4 shrink-0 text-gold-700" /> Verified sellers appear with a trust badge on every lot.</li>
              <li className="flex gap-2"><Landmark className="mt-0.5 size-4 shrink-0 text-gold-700" /> Bank details are checked before the first payout is released.</li>
              <li className="flex gap-2"><Clock3 className="mt-0.5 size-4 shrink-0 text-gold-700" /> Changes to legal details trigger a quick re-verification.</li>
            </ul>
          </Panel>
        </div>

        <div className="xl:col-span-8">
          <Panel title="Business details" description="Changes to your public profile are reflected across the marketplace immediately.">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <Label htmlFor="s-name">Business / gallery name</Label>
                  <Input id="s-name" aria-invalid={!!errors.name} {...register("name")} />
                  <FieldError>{errors.name?.message}</FieldError>
                </Field>
                <Field>
                  <Label htmlFor="s-owner">Owner / authorised signatory</Label>
                  <Input id="s-owner" aria-invalid={!!errors.ownerName} {...register("ownerName")} />
                  <FieldError>{errors.ownerName?.message}</FieldError>
                </Field>
                <Field>
                  <Label htmlFor="s-email">Business email</Label>
                  <Input id="s-email" type="email" aria-invalid={!!errors.email} {...register("email")} />
                  <FieldError>{errors.email?.message}</FieldError>
                </Field>
                <Field>
                  <Label htmlFor="s-phone">Phone</Label>
                  <Input id="s-phone" aria-invalid={!!errors.phone} {...register("phone")} />
                  <FieldError>{errors.phone?.message}</FieldError>
                </Field>
                <div className="grid grid-cols-2 gap-4">
                  <Field>
                    <Label>City</Label>
                    <Select value={city} onValueChange={(v) => setValue("city", v, { shouldValidate: true, shouldDirty: true })}>
                      <SelectTrigger><SelectValue placeholder="City" /></SelectTrigger>
                      <SelectContent>{POPULAR_CITIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                    </Select>
                    <FieldError>{errors.city?.message}</FieldError>
                  </Field>
                  <Field>
                    <Label>State</Label>
                    <Select value={state} onValueChange={(v) => setValue("state", v, { shouldValidate: true, shouldDirty: true })}>
                      <SelectTrigger><SelectValue placeholder="State" /></SelectTrigger>
                      <SelectContent>{INDIAN_STATES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                    </Select>
                    <FieldError>{errors.state?.message}</FieldError>
                  </Field>
                </div>
                <Field>
                  <Label htmlFor="s-spec">Specialisation</Label>
                  <Input id="s-spec" placeholder="e.g. Miniature paintings & court artefacts" aria-invalid={!!errors.specialisation} {...register("specialisation")} />
                  <FieldError>{errors.specialisation?.message}</FieldError>
                </Field>
              </div>
              <Field>
                <Label htmlFor="s-about">About your gallery</Label>
                <Textarea id="s-about" rows={4} aria-invalid={!!errors.about} {...register("about")} />
                <FieldError>{errors.about?.message}</FieldError>
              </Field>

              <div className="rounded-lg border border-border bg-paper-50 p-4">
                <p className="mb-3 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-500"><Building2 className="size-3.5" /> Statutory & settlement details</p>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field>
                    <Label htmlFor="s-gstin">GSTIN</Label>
                    <Input id="s-gstin" className="font-mono uppercase" aria-invalid={!!errors.gstin} {...register("gstin")} />
                    <FieldError>{errors.gstin?.message}</FieldError>
                  </Field>
                  <Field>
                    <Label htmlFor="s-pan">PAN</Label>
                    <Input id="s-pan" className="font-mono uppercase" aria-invalid={!!errors.pan} {...register("pan")} />
                    <FieldError>{errors.pan?.message}</FieldError>
                  </Field>
                  <Field>
                    <Label htmlFor="s-bank">Settlement account</Label>
                    <Input id="s-bank" aria-invalid={!!errors.bankAccount} {...register("bankAccount")} />
                    <FieldError>{errors.bankAccount?.message}</FieldError>
                  </Field>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-5">
                <Button type="submit" disabled={isSubmitting || !isDirty}>{isSubmitting ? "Saving…" : "Save profile"}</Button>
                <Button type="button" variant="outline" disabled={!isDirty} onClick={() => reset()}>Discard</Button>
                {isDirty && <span className="text-[12px] text-gold-700">You have unsaved changes</span>}
              </div>
            </form>
          </Panel>
        </div>
      </div>
    </div>
  );
}
