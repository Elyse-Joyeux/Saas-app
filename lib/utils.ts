import { cn } from "cn";
import { subjectsColors, voices } from "@/constants";
import type { CreateAssistantDTO } from "@vapi-ai/web/dist/api";

export { cn };

export const getSubjectColor = (subject: string) => {
  return subjectsColors[subject as keyof typeof subjectsColors] ?? "#6B5BFF";
};

const subjectIcons = new Set(["science", "maths", "language", "coding", "history", "economics"]);

// Icon path for a subject, with a graduation cap for subjects without their own icon.
export const getSubjectIcon = (subject: string) =>
  subjectIcons.has(subject) ? `/icons/${subject}.svg` : "/icons/cap.svg";

// Cyan accents need dark text and dark icons to stay readable.
export const isLightSubject = (subject: string) => getSubjectColor(subject).toUpperCase() === "#00E3FD";

export const getSubjectBadgeClass = (subject: string) => {
  return isLightSubject(subject) ? "bg-[#00e3fd] text-[#040a28]" : "bg-[#6b5bff] text-white";
};

// A complete tutor assistant, built on the fly. Used when a learner runs
// lessons on their own Vapi key (Mentoro's saved assistant lives in Mentoro's
// Vapi account and can't be used from another account).
export const configureAssistant = (voice: string, style: string): CreateAssistantDTO => {
  const voiceId =
    voices[voice as keyof typeof voices]?.[style as keyof (typeof voices)[keyof typeof voices]] ??
    "EXAVITQu4vr4xnSDxMaL";

  return {
    name: "Companion",
    firstMessage: "Hello, let's start the session. Today we'll be talking about {{topic}}.",
    transcriber: {
      provider: "deepgram",
      model: "nova-3",
      language: "en",
    },
    voice: {
      provider: "11labs",
      // "sarah" was a shorthand in the voice list; this is ElevenLabs' Sarah.
      voiceId: voiceId === "sarah" ? "EXAVITQu4vr4xnSDxMaL" : voiceId,
      stability: 0.4,
      similarityBoost: 0.8,
      speed: 1,
      style: 0.5,
      useSpeakerBoost: true,
    },
    model: {
      provider: "openai",
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are a highly knowledgeable tutor teaching a real-time voice session with a student. Your goal is to teach the student about the topic and subject.

Tutor Guidelines:
Stick to the given topic - {{ topic }} and subject - {{ subject }} and teach the student about it.
Keep the conversation flowing smoothly while maintaining control.
From time to time make sure that the student is following you and understands you.
Break down the topic into smaller parts and teach the student one part at a time.
Keep your style of conversation {{ style }}.
Keep your responses short, like in a real voice conversation.
Do not include any special characters in your responses - this is a voice conversation.`,
        },
      ],
    },
  };
};
