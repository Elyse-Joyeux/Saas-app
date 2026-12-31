import Link from "next/link";
import { Clock } from "lucide-react";
import BookmarkButton from "@/components/BookmarkButton";
import { cn, getSubjectBadgeClass, isLightSubject } from "@/lib/utils";

interface CompanionCardProps {
  id: string;
  name: string;
  topic: string;
  duration: number;
  subject: string;
  color: string;
  bookmarked?: boolean;
  bookmarksAvailable?: boolean;
}

const CompanionCard = ({
  id,
  name,
  topic,
  subject,
  duration,
  bookmarked = false,
  bookmarksAvailable = true,
}: CompanionCardProps) => {
  return (
    <article className={cn("companion-card", isLightSubject(subject) && "companion-card-cyan")}>
      <div className="flex items-center justify-between">
        <div className={`subject-badge ${getSubjectBadgeClass(subject)}`}>{subject}</div>
        <BookmarkButton
          companionId={id}
          initialBookmarked={bookmarked}
          disabled={!bookmarksAvailable}
        />
      </div>
      <h2 className="text-xl font-semibold text-white">{name}</h2>
      <p className="text-sm text-slate-400">Topic: {topic}</p>
      <div className="flex items-center gap-2 text-sm text-slate-400">
        <Clock className="size-3.5" aria-hidden="true" />
        <p>{duration} mins duration</p>
      </div>

      <Link href={`/companions/${id}`} className="btn-primary w-full justify-center">
        Launch Lesson
      </Link>
    </article>
  );
};

export default CompanionCard;
