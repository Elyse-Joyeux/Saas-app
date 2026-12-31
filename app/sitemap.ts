import type { MetadataRoute } from "next";
import { siteUrl, waitlistMode } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const waitlist = { url: `${siteUrl}/waitlist`, changeFrequency: "weekly" as const, priority: 1 };
  const legal = [
    { url: `${siteUrl}/pricing`, changeFrequency: "monthly" as const, priority: 0.6 },
    { url: `${siteUrl}/help`, changeFrequency: "monthly" as const, priority: 0.4 },
    { url: `${siteUrl}/contact`, changeFrequency: "yearly" as const, priority: 0.3 },
    { url: `${siteUrl}/privacy`, changeFrequency: "yearly" as const, priority: 0.2 },
    { url: `${siteUrl}/terms`, changeFrequency: "yearly" as const, priority: 0.2 },
  ];
  if (waitlistMode) return [waitlist, ...legal];

  return [
    { url: siteUrl, changeFrequency: "weekly", priority: 1 },
    { ...waitlist, priority: 0.8 },
    ...legal,
  ];
}
