import { redirect } from "next/navigation";

// Old plans page; pricing and checkout now live on /pricing.
export default function SubscriptionPage() {
  redirect("/pricing");
}
