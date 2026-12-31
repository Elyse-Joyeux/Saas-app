import { Clock } from "lucide-react";
import Image from "next/image";
import { recentSessions } from "@/constants";
import { cn, getSubjectBadgeClass, isLightSubject } from "@/lib/utils";

export default function ProductPreview({
  title = "Companion Library",
  eyebrow = "Product preview",
  showToolbar = true,
  limit = 6,
}: {
  title?: string;
  eyebrow?: string;
  showToolbar?: boolean;
  limit?: number;
}) {
  return (
    <div>
      <div className="mb-5 flex items-end justify-between gap-3">
        <div>
          <p className="text-sm text-cyan-300">{eyebrow}</p>
          <h2 className="text-3xl font-bold text-white">{title}</h2>
        </div>
        <p className="hidden max-w-xs text-right text-sm text-slate-400 sm:block">
          {showToolbar ? "Search, filter, and launch a voice lesson in one tap." : "Each one teaches a topic you choose."}
        </p>
      </div>
      {showToolbar && (
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:justify-end">
        <div className="flex h-11 items-center rounded-[0.8rem] border border-white/10 bg-[#040a28] px-4 text-sm text-slate-500">
          Search your companions...
        </div>
        <div className="flex h-11 items-center rounded-[0.8rem] border border-white/10 bg-[#040a28] px-4 text-sm text-slate-400">
          Select subject
        </div>
      </div>
      )}
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {recentSessions.slice(0, limit).map((companion) => (
          <article key={companion.id} className={cn("companion-card", isLightSubject(companion.subject) && "companion-card-cyan")}>
            <div className="flex items-center justify-between">
              <span className={`subject-badge ${getSubjectBadgeClass(companion.subject)}`}>
                {companion.subject}
              </span>
              <span className="companion-bookmark pointer-events-none" aria-hidden="true">
                <Image src="/icons/bookmark.svg" alt="" width={14} height={16} className="brightness-0 invert" />
              </span>
            </div>
            <h3 className="text-xl font-bold text-white">{companion.name}</h3>
            <p className="text-sm text-slate-400">Topic: {companion.topic}</p>
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <Clock className="size-3.5" aria-hidden="true" />
              {companion.duration} mins duration
            </div>
            <div className="btn-primary pointer-events-none w-full justify-center">Launch Lesson</div>
          </article>
        ))}
      </div>
    </div>
  );
}
