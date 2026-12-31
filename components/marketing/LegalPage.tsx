import SiteFooter from "@/components/marketing/SiteFooter";

type Section = { heading: string; body: React.ReactNode };

export default function LegalPage({ title, updated, sections }: { title: string; updated: string; sections: Section[] }) {
  return (
    <>
      <main className="max-w-3xl gap-6 py-12">
        <div>
          <h1 className="text-4xl">{title}</h1>
          <p className="mt-2 text-sm text-slate-400">Last updated {updated}</p>
        </div>
        <div className="surface-card flex flex-col gap-6 p-6 sm:p-8">
          {sections.map(({ heading, body }) => (
            <section key={heading}>
              <h2 className="text-lg font-semibold text-white">{heading}</h2>
              <div className="mt-2 flex flex-col gap-2 text-sm leading-relaxed text-slate-300">{body}</div>
            </section>
          ))}
        </div>
      </main>
      <SiteFooter variant="waitlist" />
    </>
  );
}
