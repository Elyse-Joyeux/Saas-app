import Image from "next/image";
import Link from "next/link";
import { cn, getSubjectBadgeClass, getSubjectColor, getSubjectIcon, isLightSubject } from "@/lib/utils";
import BookmarkButton from "@/components/BookmarkButton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface CompanionListItem {
  id: string;
  name: string;
  subject: string;
  topic: string;
  duration: number;
}

interface CompanionsListProps {
  title: string;
  companions?: CompanionListItem[];
  classNames?: string;
  showBookmarks?: boolean;
  bookmarkedIds?: string[];
  bookmarksAvailable?: boolean;
}

export default function CompanionsList({
  title,
  companions = [],
  classNames,
  showBookmarks = false,
  bookmarkedIds = [],
  bookmarksAvailable = true,
}: CompanionsListProps) {
  const bookmarked = new Set(bookmarkedIds);
  return (
    <article className={cn("companion-list", classNames)}>
      <h2 className="text-2xl font-bold text-white">{title}</h2>
      {companions.length === 0 ? (
        <p className="mt-4 text-muted-foreground">Nothing here yet.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="border-white/8 hover:bg-transparent">
              <TableHead className="w-2/3 text-xs tracking-wide text-slate-400 uppercase">Lessons</TableHead>
              <TableHead className="text-xs tracking-wide text-slate-400 uppercase">Subject</TableHead>
              <TableHead className="text-right text-xs tracking-wide text-slate-400 uppercase">Duration</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {companions.map(({ id, subject, name, topic, duration }) => (
              <TableRow key={id} className="border-white/8 hover:bg-white/5">
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Link href={`/companions/${id}`} className="flex min-w-0 flex-1 items-center gap-3">
                      <div
                        className="flex size-11 shrink-0 items-center justify-center rounded-[0.7rem] max-md:hidden"
                        style={{ backgroundColor: getSubjectColor(subject) }}
                      >
                        <Image src={getSubjectIcon(subject)} alt="" width={22} height={22} className={isLightSubject(subject) ? "brightness-0" : "brightness-0 invert"} />
                      </div>
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <p className="text-base font-bold text-white sm:text-lg">{name}</p>
                        <p className="line-clamp-2 text-sm text-slate-400">Topic: {topic}</p>
                      </div>
                    </Link>
                    {showBookmarks && (
                      <BookmarkButton
                        companionId={id}
                        initialBookmarked={bookmarked.has(id)}
                        disabled={!bookmarksAvailable}
                      />
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <span className={`subject-badge hidden w-fit md:inline-block ${getSubjectBadgeClass(subject)}`}>
                    {subject}
                  </span>
                  <span
                    className="flex w-fit items-center justify-center rounded-lg p-2 md:hidden"
                    style={{ backgroundColor: getSubjectColor(subject) }}
                  >
                    <Image src={getSubjectIcon(subject)} alt={subject} width={18} height={18} className={isLightSubject(subject) ? "brightness-0" : "brightness-0 invert"} />
                  </span>
                </TableCell>
                <TableCell>
                  <p className="text-right text-sm text-slate-200 sm:text-base">{duration} mins</p>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </article>
  );
}
