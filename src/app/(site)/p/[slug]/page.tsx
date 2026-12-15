"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { CmsPageView } from "@/components/marketplace/cms-page-view";

export default function CmsSlugPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug ?? "";
  return <CmsPageView slug={slug} />;
}
