import Image from "next/image";
import Link from "next/link";
import { cn, getSubjectColor } from "@/lib/utils";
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
      <h2 className="text-2xl font-bold sm:text-3xl">{title}</h2>
      {companions.length === 0 ? (
        <p className="mt-4 text-muted-foreground">Nothing here yet.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-2/3 text-lg">Lessons</TableHead>
              <TableHead className="text-lg">Subject</TableHead>
              <TableHead className="text-right text-lg">Duration</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {companions.map(({ id, subject, name, topic, duration }) => (
              <TableRow key={id}>
                <TableCell>
                  <div className="flex items-center gap-2">
                  <Link href={`/companions/${id}`} className="flex min-w-0 flex-1 items-center gap-2">
                    <div
                      className="flex size-[72px] shrink-0 items-center justify-center rounded-lg max-md:hidden"
                      style={{ backgroundColor: getSubjectColor(subject) }}
                    >
                      <Image src={`/icons/${subject}.svg`} alt="" width={35} height={35} />
                    </div>
                    <div className="flex min-w-0 flex-col gap-1">
                      <p className="text-lg font-bold sm:text-2xl">{name}</p>
                      <p className="line-clamp-2 text-sm sm:text-lg">{topic}</p>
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
                  <span className="subject-badge hidden w-fit md:inline-block">{subject}</span>
                  <span
                    className="flex w-fit items-center justify-center rounded-lg p-2 md:hidden"
                    style={{ backgroundColor: getSubjectColor(subject) }}
                  >
                    <Image src={`/icons/${subject}.svg`} alt={subject} width={18} height={18} />
                  </span>
                </TableCell>
                <TableCell>
                  <div className="flex w-full items-center justify-end gap-2">
                    <p className="text-lg sm:text-2xl">
                      {duration} <span className="max-md:hidden">mins</span>
                    </p>
                    <Image src="/icons/clock.svg" alt="" width={14} height={14} className="md:hidden" />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </article>
  );
}
