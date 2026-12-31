import { PricingTable } from "@clerk/nextjs";

const subscription = () => {
  return (
    <main className="items-center">
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="text-4xl sm:text-5xl">Choose Your Learning Journey</h1>
        <p className="mt-3 text-slate-400">
          Start free, upgrade anytime. Unlock smarter conversations, deeper insights, and unlimited potential with a
          plan that fits your goals.
        </p>
      </div>
      <div className="mt-10 w-full">
        <PricingTable
          appearance={{
            variables: {
              colorBackground: "#0f1838",
              colorPrimary: "#00e3fd",
              colorForeground: "#f8fafc",
              borderRadius: "1.25rem",
            },
          }}
        />
      </div>
    </main>
  );
};

export default subscription;
