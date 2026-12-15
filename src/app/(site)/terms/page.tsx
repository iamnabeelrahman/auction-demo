import { CmsPageView } from "@/components/marketplace/cms-page-view";

export const metadata = { title: "Terms & Conditions" };

export default function TermsPage() {
  return <CmsPageView slug="terms" fallbackTitle="Terms & Conditions" />;
}
