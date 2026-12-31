"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useState, useTransition } from "react";
import { addBookmark, removeBookmark } from "@/lib/actions/companion.actions";

interface BookmarkButtonProps {
  companionId: string;
  initialBookmarked?: boolean;
  disabled?: boolean;
  className?: string;
}

export default function BookmarkButton({
  companionId,
  initialBookmarked = false,
  disabled = false,
  className,
}: BookmarkButtonProps) {
  const pathname = usePathname();
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const toggleBookmark = () => {
    if (disabled || isPending) return;
    setMessage(null);
    startTransition(async () => {
      try {
        const result = bookmarked
          ? await removeBookmark(companionId, pathname)
          : await addBookmark(companionId, pathname);

        if (!result.ok) {
          setMessage(
            result.reason === "sign-in"
              ? "Sign in to save companions."
              : "Bookmarks are unavailable until the Supabase bookmarks table is set up.",
          );
          return;
        }

        setBookmarked(result.bookmarked);
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "Could not update bookmark.");
      }
    });
  };

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        className={className ?? "companion-bookmark"}
        onClick={toggleBookmark}
        disabled={disabled || isPending}
        aria-label={disabled ? "Bookmarks unavailable" : bookmarked ? "Remove bookmark" : "Bookmark companion"}
        aria-pressed={bookmarked}
        title={disabled ? "Bookmarks table is unavailable" : bookmarked ? "Remove bookmark" : "Save bookmark"}
      >
        <Image
          src={bookmarked ? "/icons/bookmark-filled.svg" : "/icons/bookmark.svg"}
          alt=""
          width={16}
          height={18}
          className="brightness-0 invert"
        />
      </button>
      {message && <span role="status" className="max-w-48 text-right text-xs">{message}</span>}
    </span>
  );
}
