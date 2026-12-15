"use client";

import * as React from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Clock3, Mail, MapPin, Phone, Send } from "lucide-react";
import { toast } from "sonner";
import { SITE } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Label, Field, FieldError } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const schema = z.object({
  name: z.string().min(2, "Enter your name"),
  email: z.string().email("Enter a valid email"),
  phone: z.string().min(10, "Enter a contact number").max(16),
  topic: z.enum(["Buying", "Selling / Consignment", "Account & KYC", "Payments", "Other"]),
  message: z.string().min(20, "Tell us a little more (at least 20 characters)").max(1200),
});
type Form = z.infer<typeof schema>;

export default function ContactPage() {
  const [sent, setSent] = React.useState<{ ref: string } | null>(null);
  const {
    register, handleSubmit, setValue, watch, reset,
    formState: { errors, isSubmitting },
  } = useForm<Form>({ resolver: zodResolver(schema), defaultValues: { name: "", email: "", phone: "", topic: "Selling / Consignment", message: "" } });
  const topic = watch("topic");

  const onSubmit = async (v: Form) => {
    await new Promise((r) => setTimeout(r, 500));
    const ref = `MSG-${Math.floor(4000 + Math.random() * 5000)}`;
    setSent({ ref });
    reset();
    toast.success("Message sent to the auction desk", { description: `Reference ${ref} — we reply within two working days.` });
    void v;
  };

  return (
    <div className="bg-background">
      <div className="border-b border-border bg-paper-100/70">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <p className="eyebrow text-gold-700">We&apos;re here to help</p>
          <h1 className="mt-2 font-display text-[36px] font-semibold leading-tight tracking-tight text-ink-900 sm:text-[44px]">Contact the auction desk</h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
            Questions about a lot, a consignment or a payment? Reach the right desk directly, or send us a note and we&apos;ll respond within two working days.
          </p>
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Info */}
        <div className="space-y-5 lg:col-span-5">
          {[
            { icon: MapPin, t: "Visit the saleroom", d: SITE.address, note: "Viewings by appointment only" },
            { icon: Phone, t: "Call the concierge", d: SITE.phone, note: SITE.hours },
            { icon: Mail, t: "Email us", d: SITE.email, note: "Replies within two working days" },
            { icon: Clock3, t: "Office hours", d: "Monday – Saturday", note: "10:00 AM – 7:00 PM IST" },
          ].map((c) => (
            <div key={c.t} className="flex gap-4 rounded-xl border border-border bg-card p-5 shadow-xs">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-md border border-gold-200 bg-gold-50 text-gold-700"><c.icon className="size-5" /></span>
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-400">{c.t}</p>
                <p className="mt-1 font-medium text-ink-900">{c.d}</p>
                <p className="mt-0.5 text-[12.5px] text-ink-500">{c.note}</p>
              </div>
            </div>
          ))}
          <div className="rounded-xl border border-gold-200 bg-gold-50/70 p-5 text-[13px] leading-relaxed text-ink-700">
            <p className="font-semibold text-ink-900">Selling with Darbar?</p>
            <p className="mt-1">Send photographs, provenance notes and your reserve expectation. Our specialists will respond with an estimated range and proposed sale.</p>
            <Link href="/seller" className="mt-2 inline-block font-semibold text-gold-800 underline underline-offset-2">Open the seller dashboard →</Link>
          </div>
        </div>

        {/* Form */}
        <div className="lg:col-span-7">
          <div className="rounded-xl border border-border bg-card p-6 shadow-xs sm:p-8">
            {sent ? (
              <div className="py-10 text-center">
                <span className="mx-auto flex size-12 items-center justify-center rounded-full border border-[#bfdfca] bg-[#eef8f1] text-[#17603c]"><Send className="size-5" /></span>
                <h2 className="mt-4 font-display text-2xl font-semibold text-ink-900">Thank you — your message is on its way</h2>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                  Reference <span className="font-mono font-semibold text-ink-900">{sent.ref}</span>. A member of the auction desk will reply within two working days.
                </p>
                <Button className="mt-6" variant="outline" onClick={() => setSent(null)}>Send another message</Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
                <h2 className="font-display text-2xl font-semibold text-ink-900">Send us a message</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <Label htmlFor="c-name">Full name</Label>
                    <Input id="c-name" placeholder="Your name" aria-invalid={!!errors.name} {...register("name")} />
                    <FieldError>{errors.name?.message}</FieldError>
                  </Field>
                  <Field>
                    <Label htmlFor="c-phone">Phone</Label>
                    <Input id="c-phone" placeholder="+91 98xxx xxxxx" aria-invalid={!!errors.phone} {...register("phone")} />
                    <FieldError>{errors.phone?.message}</FieldError>
                  </Field>
                </div>
                <Field>
                  <Label htmlFor="c-email">Email address</Label>
                  <Input id="c-email" type="email" placeholder="you@example.com" aria-invalid={!!errors.email} {...register("email")} />
                  <FieldError>{errors.email?.message}</FieldError>
                </Field>
                <Field>
                  <Label>What is this about?</Label>
                  <Select value={topic} onValueChange={(v) => setValue("topic", v as Form["topic"], { shouldValidate: true })}>
                    <SelectTrigger><SelectValue placeholder="Choose a topic" /></SelectTrigger>
                    <SelectContent>
                      {["Buying", "Selling / Consignment", "Account & KYC", "Payments", "Other"].map((t) => (
                        <SelectItem key={t} value={t}>{t}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field>
                  <Label htmlFor="c-message">Message</Label>
                  <Textarea id="c-message" rows={5} placeholder="Tell us about the lot, the consignment or the question…" aria-invalid={!!errors.message} {...register("message")} />
                  <FieldError>{errors.message?.message}</FieldError>
                </Field>
                <Button type="submit" size="lg" disabled={isSubmitting}>
                  {isSubmitting ? "Sending…" : "Send message"} <Send />
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
