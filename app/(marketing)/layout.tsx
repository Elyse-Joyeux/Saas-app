import WaitlistHeader from "@/components/marketing/WaitlistHeader";

// Pre-launch pages get a focused header: brand and one call to action.
// App navigation (companions, journey, auth) lives in app/(app)/layout.tsx.
export default function MarketingLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <WaitlistHeader />
      {children}
    </>
  );
}
