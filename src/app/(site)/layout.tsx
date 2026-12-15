import { SiteHeader, SiteFooter } from "@/components/layout/site-shell";
import { StoreGate } from "@/components/providers";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <SiteHeader />
      <main className="flex-1">
        <StoreGate>{children}</StoreGate>
      </main>
      <SiteFooter />
    </div>
  );
}
