import { Suspense } from "react";
import { getUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Clock, Pencil } from "lucide-react";
import DeleteCompanionButton from "@/components/DeleteCompanionButton";
import CompanionComponent from "@/components/CompanionComponent";
import { getSubjectBadgeClass, getSubjectColor, getSubjectIcon, isLightSubject } from "@/lib/utils";
import { getCompanion } from "@/lib/actions/companion.actions";

type CompanionSessionProps = {
  params: Promise<{ id: string }>;
};

async function CompanionSession({ params }: CompanionSessionProps) {
  const { id } = await params;
  const user = await getUser();
  if (!user) redirect(`/sign-in?redirect_url=/companions/${id}`);

  const companion = await getCompanion(id);
  if (!companion?.name) redirect("/companions");

  return (
    <main>
      <article className="surface-card flex items-center justify-between gap-4 p-5 max-md:flex-col max-md:items-start">
        <div className="flex items-center gap-3">
          <div
            className="flex size-14 items-center justify-center rounded-2xl max-md:hidden"
            style={{ backgroundColor: getSubjectColor(companion.subject) }}
          >
            <Image src={getSubjectIcon(companion.subject)} alt={companion.subject} width={28} height={28} className={isLightSubject(companion.subject) ? "brightness-0" : "brightness-0 invert"} />
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-2xl font-bold text-white">{companion.name}</p>
              <div className={`subject-badge ${getSubjectBadgeClass(companion.subject)}`}>{companion.subject}</div>
            </div>
            <p className="text-sm text-slate-400">Topic: {companion.topic}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-cyan-300">
            <Clock className="size-4" aria-hidden="true" />
            <span className="font-semibold">{companion.duration} mins</span>
          </div>
          {companion.author === user.id && (
            <>
              <Link
                href={`/companions/${id}/edit`}
                className="inline-flex items-center gap-1.5 rounded-[0.8rem] border border-white/10 px-3 py-2 text-xs text-slate-200 transition hover:bg-white/5"
              >
                <Pencil className="size-3.5" aria-hidden="true" /> Edit
              </Link>
              <DeleteCompanionButton id={id} />
            </>
          )}
        </div>
      </article>
      <CompanionComponent
        {...companion}
        companionId={id}
        duration={companion.duration}
        userName={user.firstName ?? "Student"}
        userImage={user.imageUrl || "/images/logo.svg"}
      />
    </main>
  );
}

export default function CompanionSessionPage(props: CompanionSessionProps) {
  return (
    <Suspense fallback={<main aria-busy="true">Loading lesson…</main>}>
      <CompanionSession {...props} />
    </Suspense>
  );
}
