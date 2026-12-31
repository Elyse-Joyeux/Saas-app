import Link from "next/link";
import { Plus } from "lucide-react";
import FeatureIconGrid from "@/components/marketing/FeatureIconGrid";

const CTA = () => {
  return (
    <section className="cta-section">
      <div className="cta-badge">Start learning your way.</div>
      <h2 className="text-2xl font-bold">Build a Personalized Learning Companion</h2>
      <p className="text-sm text-slate-300">
        Pick a name, subject, voice, & personality — and start learning through voice conversations that feel natural
        and fun.
      </p>
      <FeatureIconGrid compact />
      <Link href="/companions/new" className="btn-primary w-full justify-center">
        <Plus className="size-4" aria-hidden="true" />
        Add New Companion
      </Link>
    </section>
  );
};

export default CTA;
