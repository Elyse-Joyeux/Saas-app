// Shared by the feedback form, the server action and the admin inbox.
export const FEEDBACK_KINDS = ["bug", "improvement", "feature", "praise", "other"] as const;
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number];

export const FEEDBACK_KIND_LABELS: Record<FeedbackKind, string> = {
  bug: "Bug report",
  improvement: "Improvement",
  feature: "Feature request",
  praise: "Something I love",
  other: "Other",
};

export const FEEDBACK_STATUSES = ["new", "planned", "in_progress", "done", "wont_fix"] as const;
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];

export const FEEDBACK_STATUS_LABELS: Record<FeedbackStatus, string> = {
  new: "New",
  planned: "Planned",
  in_progress: "In progress",
  done: "Done",
  wont_fix: "Won't fix",
};
