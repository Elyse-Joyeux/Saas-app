import { Suspense } from "react";
import { currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Image from "next/image";
import CompanionComponent from "@/components/CompanionComponent";
import { getSubjectColor } from "@/lib/utils";
import { getCompanion } from "@/lib/actions/companion.actions";

type CompanionSessionProps = {
  params: Promise<{ id: string }>;
};

async function CompanionSession({ params }: CompanionSessionProps) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) redirect("/sign-in");

  const companion = await getCompanion(id);
  if (!companion?.name) redirect("/companions");

  return (
    <main>
      <article className="flex justify-between rounded-border border-2 p-6 max-md:flex-col">
        <div className="flex items-center gap-2">
          <div
            className="flex size-[72px] items-center justify-center rounded-lg max-md:hidden"
            style={{ backgroundColor: getSubjectColor(companion.subject) }}
          >
            <Image src={`/icons/${companion.subject}.svg`} alt={companion.subject} width={35} height={35} />
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <p className="text-2xl font-bold">{companion.name}</p>
              <div className="subject-badge max-sm:hidden">{companion.subject}</div>
            </div>
            <p className="text-lg">{companion.topic}</p>
          </div>
        </div>
        <div className="items-start text-2xl font-semibold max-md:hidden">{companion.duration} minutes</div>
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
