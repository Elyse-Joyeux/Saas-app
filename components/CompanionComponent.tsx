'use client';

import type Vapi from "@vapi-ai/web";
import * as Sentry from "@sentry/nextjs";
import {useEffect, useRef, useState, useSyncExternalStore} from 'react'
import { cn, configureAssistant, getSubjectColor, getSubjectIcon, isLightSubject } from "@/lib/utils";
import { getOwnVapiKey, setOwnVapiKey, subscribeOwnVapiKey } from "@/lib/vapi-key";
import OwnVapiKeyForm from "@/components/vapi/OwnVapiKeyForm";
import {createVapiClient} from "@/lib/actions/vapi.sdk";
import Image from "next/image";
import { Repeat } from "lucide-react";
import {Lottie, type LottieHandle} from "lottie-react";
import soundwaves from '@/constants/soundwaves.json'
import {saveLesson} from "@/lib/actions/lesson.actions";
import Link from "next/link";
import {getConversationPermissionStatus} from "@/lib/actions/companion.actions";

const assistantId = process.env.NEXT_PUBLIC_VAPI_ASSISTANT_ID || "f844b2b0-edc2-4e54-9b3b-bbb62e4ce943";


// Vapi emits many error shapes. Some are harmless (audio effects failed, the
// call keeps going); the rest end the call. Turn them into a clear message.
const NON_FATAL_VAPI_ERRORS = /^(audio-processing|audio-observer)/;

function findMessage(value: unknown, depth = 0): string | null {
    if (depth > 4 || value == null) return null;
    if (typeof value === "string") return value.trim() || null;
    if (Array.isArray(value)) return value.map((v) => findMessage(v, depth + 1)).filter(Boolean).join(", ") || null;
    if (typeof value === "object") {
        const obj = value as Record<string, unknown>;
        for (const key of ["message", "errorMsg", "error", "msg", "reason"]) {
            const found = findMessage(obj[key], depth + 1);
            if (found) return found;
        }
    }
    return null;
}

function describeVapiError(error: unknown): { fatal: boolean; message: string; credit?: boolean } {
    const type = typeof error === "object" && error && "type" in error ? String((error as { type: unknown }).type) : "";
    if (NON_FATAL_VAPI_ERRORS.test(type)) return { fatal: false, message: "" };

    const raw = findMessage(error) ?? "";
    const text = `${type} ${raw}`.toLowerCase();

    if (text.includes("notallowederror") || text.includes("permission denied") || text.includes("permission dismissed")) {
        return { fatal: true, message: "Mentoro needs your microphone. Allow microphone access in your browser (the icon in the address bar), then try again." };
    }
    if (text.includes("notfounderror") || text.includes("requested device not found")) {
        return { fatal: true, message: "No microphone was found. Connect a microphone or headset and try again." };
    }
    if (text.includes("notreadableerror") || text.includes("could not start audio source")) {
        return { fatal: true, message: "Your microphone is being used by another app. Close it there and try again." };
    }
    if (text.includes("wallet") || text.includes("credit") || text.includes("balance") || text.includes("billing")) {
        return { fatal: true, credit: true, message: "Voice lessons are paused right now because the voice service is out of credit." };
    }
    if (text.includes("unauthorized") || text.includes("invalid key") || text.includes("401") || text.includes("403")) {
        return { fatal: true, message: "The voice service rejected the app's key. Check NEXT_PUBLIC_VAPI_WEB_TOKEN (Vapi public key) in Vercel." };
    }
    if (text.includes("assistant") && (text.includes("not found") || text.includes("404"))) {
        return { fatal: true, message: "The voice assistant was not found. Check NEXT_PUBLIC_VAPI_ASSISTANT_ID in Vercel." };
    }
    if (text.includes("meeting has ended") || text.includes("ejected")) {
        return { fatal: true, message: "The lesson ended unexpectedly. Please start it again." };
    }
    if (type.startsWith("daily") || text.includes("network") || text.includes("failed to fetch") || text.includes("websocket")) {
        return { fatal: true, message: "Could not reach the voice service. Check your internet connection, turn off any VPN or firewall that blocks calls, and try again." };
    }
    return { fatal: true, message: raw ? `Vapi could not connect to the lesson: ${raw}` : "Vapi could not connect to the lesson. Please try again." };
}

enum CallStatus {
    INACTIVE = 'INACTIVE',
    CONNECTING = 'CONNECTING',
    ACTIVE = 'ACTIVE',
    FINISHED = 'FINISHED',
}

const CompanionComponent = ({ companionId, subject, topic, name, userName, userImage, voice, style, duration }: CompanionComponentProps) => {
    // The learner's own Vapi public key, if they added one (kept in this browser only).
    const ownKey = useSyncExternalStore(subscribeOwnVapiKey, getOwnVapiKey, () => null);
    const [showKeyForm, setShowKeyForm] = useState(false);
    const [keyFormReason, setKeyFormReason] = useState<"credit" | "limit">("credit");
    const retryAfterKeyRef = useRef(false);
    const [callStatus, setCallStatus] = useState<CallStatus>(CallStatus.INACTIVE);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [messages, setMessages] = useState<SavedMessage[]>([]);
    const [callError, setCallError] = useState<string | null>(() =>
        process.env.NEXT_PUBLIC_VAPI_WEB_TOKEN
            ? null
            : "Add NEXT_PUBLIC_VAPI_WEB_TOKEN to .env.local to start a lesson.",
    );
    const [historyNotice, setHistoryNotice] = useState<string | null>(null);
    const [needsSubscription, setNeedsSubscription] = useState(false);
    const [savedNotice, setSavedNotice] = useState<string | null>(null);
    const messagesRef = useRef<SavedMessage[]>([]);
    const startedAtRef = useRef<number | null>(null);

    // Shows a lesson error. When the voice credit ran out, offer the own-key form
    // (or, if the learner already uses their own key, tell them it's their credit).
    const showError = (error: unknown, fallback?: string) => {
        const described = describeVapiError(error);
        if (described.credit) {
            if (getOwnVapiKey()) {
                void handleOwnKeyOutOfCredit();
            } else {
                setCallError(null);
                setKeyFormReason("credit");
                setShowKeyForm(true);
            }
            return;
        }
        setCallError(fallback ?? described.message);
    };

    // The learner's own Vapi key ran out of credit. Paid learners switch back to
    // Mentoro's voice minutes automatically; Basic learners are asked to upgrade.
    const handleOwnKeyOutOfCredit = async () => {
        try {
            const access = await getConversationPermissionStatus();
            if (access.allowed && access.limit === null) {
                setOwnVapiKey(null);
                retryAfterKeyRef.current = true;
                setCallError(null);
                setSavedNotice(null);
                setHistoryNotice("Your Vapi credit ran out, so we switched you back to Mentoro's voice included in your plan. Starting your lesson…");
                return;
            }
        } catch {
            // Fall through to the upgrade message.
        }
        setShowKeyForm(false);
        setNeedsSubscription(true);
        setCallError("Your own Vapi key has run out of credit. Upgrade to Core or Pro to keep learning with unlimited lessons on Mentoro's voice.");
    };

    const lottieRef = useRef<LottieHandle>(null);
    const vapiRef = useRef<Vapi | null>(null);

    useEffect(() => {
        if(lottieRef) {
            if(isSpeaking) {
                lottieRef.current?.play()
            } else {
                lottieRef.current?.stop()
            }
        }
    }, [isSpeaking, lottieRef])

    useEffect(() => {
        const vapi = createVapiClient(ownKey);
        if (!vapi) return;

        vapiRef.current = vapi;
        const onCallStart = () => {
            messagesRef.current = [];
            startedAtRef.current = Date.now();
            setMessages([]);
            setCallStatus(CallStatus.ACTIVE);
        };

        const onCallEnd = () => {
            setCallStatus(CallStatus.FINISHED);
            const transcript = [...messagesRef.current].reverse().map((m) => ({
                role: m.role === "assistant" ? "assistant" as const : "user" as const,
                content: m.content,
            }));
            const durationSeconds = startedAtRef.current ? (Date.now() - startedAtRef.current) / 1000 : 0;
            startedAtRef.current = null;
            void saveLesson({ companionId, transcript, durationSeconds, ownVoiceKey: Boolean(getOwnVapiKey()) })
                .then((result) => {
                    if (result.saved) {
                        setSavedNotice(
                            result.transcriptSaved
                                ? "Lesson saved with its transcript."
                                : result.transcriptCapped
                                    ? "Lesson saved. Your Basic plan keeps 3 transcripts, so this one was not stored. Upgrade to keep them all."
                                    : "Lesson saved to your history.",
                        );
                    } else {
                        setHistoryNotice("Lesson ended, but Supabase could not save it to My Journey because session_history is missing from the active project's schema cache.");
                    }
                })
                .catch((error: unknown) => {
                    Sentry.captureException(error);
                    setHistoryNotice(error instanceof Error ? `Lesson ended, but its history was not saved: ${error.message}` : "Lesson ended, but its history was not saved.");
                });
        }

        const onMessage = (message: Message) => {
            if(message.type === 'transcript' && message.transcriptType === 'final') {
                const newMessage= { role: message.role, content: message.transcript}
                messagesRef.current = [newMessage, ...messagesRef.current]
                setMessages(messagesRef.current)
            }
        }

        const onSpeechStart = () => setIsSpeaking(true);
        const onSpeechEnd = () => setIsSpeaking(false);

        const onError = (error: unknown) => {
            const { fatal, message } = describeVapiError(error);
            Sentry.captureException(error instanceof Error ? error : new Error(`Vapi: ${JSON.stringify(error)}`), {
                level: fatal ? "error" : "warning",
            });
            if (!fatal) return;
            setCallStatus(CallStatus.INACTIVE);
            showError(error, message);
        };

        vapi.on('call-start', onCallStart);
        vapi.on('call-end', onCallEnd);
        vapi.on('message', onMessage);
        vapi.on('error', onError);
        vapi.on('speech-start', onSpeechStart);
        vapi.on('speech-end', onSpeechEnd);

        return () => {
            vapi.removeListener('call-start', onCallStart);
            vapi.removeListener('call-end', onCallEnd);
            vapi.removeListener('message', onMessage);
            vapi.removeListener('error', onError);
            vapi.removeListener('speech-start', onSpeechStart);
            vapi.removeListener('speech-end', onSpeechEnd);
            void vapi.stop();
            vapiRef.current = null;
        }
        // showError only uses state setters and the stored key, so a stale copy is fine.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [companionId, ownKey]);


    const toggleMicrophone = () => {
        const vapi = vapiRef.current;
        if (!vapi) return;
        const isMuted = vapi.isMuted();
        vapi.setMuted(!isMuted);
        setIsMuted(!isMuted)
    }

    const handleCall = async () => {
        const vapi = vapiRef.current;
        if (!vapi) {
            setCallError("Voice lessons are not set up yet: NEXT_PUBLIC_VAPI_WEB_TOKEN is missing.");
            return;
        }

        setCallError(null);
        setShowKeyForm(false);
        setHistoryNotice(null);
        setSavedNotice(null);
        setNeedsSubscription(false);
        setCallStatus(CallStatus.CONNECTING)

        try {
            const access = await getConversationPermissionStatus({ ownVoiceKey: Boolean(getOwnVapiKey()) });
            if (!access.allowed) {
                setCallStatus(CallStatus.INACTIVE);
                setNeedsSubscription(access.reason === "limit");
                if (access.reason === "limit") {
                    // Offer the own-key route too: lessons on your own key are unlimited.
                    setKeyFormReason("limit");
                    setShowKeyForm(true);
                }
                setCallError(
                    access.reason === "limit"
                        ? "You have used all 20 conversations included in your Basic plan this month."
                        : access.reason === "history-unavailable"
                            ? "We could not verify your monthly conversation allowance because session history is unavailable."
                            : "Sign in to start a lesson.",
                );
                return;
            }

            const overrides = {
                variableValues: {
                    name,
                    subject,
                    topic,
                    style,
                    duration: String(duration),
                },
            };
            // Mentoro's saved assistant lives in Mentoro's Vapi account, so a
            // learner's own key gets the same tutor built on the fly instead.
            if (getOwnVapiKey()) {
                await vapi.start(configureAssistant(voice, style), overrides);
            } else {
                await vapi.start(assistantId, overrides);
            }
        } catch (error) {
            // Vapi also emits an 'error' event for this; onError has already reported it.
            setCallStatus(CallStatus.INACTIVE);
            showError(error);
        }
    }

    // After the learner pastes their own key, reconnect and start the lesson by itself.
    useEffect(() => {
        if (!retryAfterKeyRef.current || !vapiRef.current) return;
        retryAfterKeyRef.current = false;
        void handleCall();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [ownKey]);

    const handleDisconnect = async () => {
        const vapi = vapiRef.current;
        if (!vapi) return;
        setCallStatus(CallStatus.FINISHED)
        await vapi.stop()
    }

    return (
        <section className="flex flex-col gap-5">
            <section className="flex gap-5 max-sm:flex-col">
                <div className="companion-section min-h-[320px] py-10">
                    <div className="companion-avatar relative" style={{ backgroundColor: getSubjectColor(subject)}}>
                        <div
                            className={
                            cn(
                                'absolute transition-opacity duration-1000', callStatus === CallStatus.FINISHED || callStatus === CallStatus.INACTIVE ? 'opacity-100' : 'opacity-0', callStatus === CallStatus.CONNECTING && 'opacity-100 animate-pulse'
                            )
                        }>
                            <Image src={getSubjectIcon(subject)} alt={subject} width={72} height={72} className={isLightSubject(subject) ? "brightness-0" : "brightness-0 invert"} />
                        </div>

                        <div className={cn('absolute transition-opacity duration-1000', callStatus === CallStatus.ACTIVE ? 'opacity-100': 'opacity-0')}>
                            <Lottie
                                lottieRef={lottieRef}
                                src={soundwaves}
                                autoplay={false}
                                className="companion-lottie"
                            />
                        </div>
                    </div>
                    <p className="text-2xl font-bold text-white">{name}</p>
                </div>

                <div className="user-section">
                    <div className="user-avatar">
                        <Image src={userImage} alt={userName} width={112} height={112} className="rounded-2xl object-cover" />
                        <p className="text-xl font-bold text-white">
                            {userName}
                        </p>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <button className="btn-mic" onClick={toggleMicrophone} disabled={callStatus !== CallStatus.ACTIVE}>
                            <Image src={isMuted ? '/icons/mic-off.svg' : '/icons/mic-on.svg'} alt="" width={24} height={24} className="brightness-0 invert" />
                            <p className="text-xs sm:text-sm">
                                {isMuted ? 'Turn on mic' : 'Turn off mic'}
                            </p>
                        </button>
                        <button
                            className={cn("btn-mic", callStatus === CallStatus.CONNECTING && "animate-pulse")}
                            onClick={handleCall}
                            disabled={callStatus === CallStatus.ACTIVE || callStatus === CallStatus.CONNECTING}
                        >
                            <Repeat className="size-4" aria-hidden="true" />
                            <p className="text-xs sm:text-sm">
                                {callStatus === CallStatus.CONNECTING
                                    ? "Connecting"
                                    : callStatus === CallStatus.FINISHED
                                      ? "Repeat"
                                      : "Start Session"}
                            </p>
                        </button>
                    </div>
                    <button
                        className="w-full cursor-pointer rounded-[0.8rem] bg-[#93000f] py-3 font-semibold text-white transition hover:bg-[#b30014] disabled:opacity-50"
                        onClick={handleDisconnect}
                        disabled={callStatus !== CallStatus.ACTIVE}
                    >
                        End Lesson
                    </button>
                    {callError && (
                        <p role="alert" className="text-sm text-destructive">
                            {callError}{" "}
                            <Link href={`/feedback?type=bug&from=${encodeURIComponent(`/companions/${companionId}`)}`} className="whitespace-nowrap font-semibold text-cyan-300 underline">
                                Report this problem
                            </Link>
                        </p>
                    )}
                    {showKeyForm && (
                        <OwnVapiKeyForm
                            reason={keyFormReason}
                            onSaved={() => {
                                setShowKeyForm(false);
                                retryAfterKeyRef.current = true;
                            }}
                        />
                    )}
                    {needsSubscription && (
                        <a href="/pricing" className="text-sm font-semibold text-cyan-300 underline">
                            {showKeyForm ? "Or upgrade for unlimited lessons" : "View subscription plans"}
                        </a>
                    )}
                    {historyNotice && <p role="status" className="text-sm text-muted-foreground">{historyNotice}</p>}
                    {savedNotice && (
                        <p role="status" className="text-sm text-slate-300">
                            {savedNotice}{" "}
                            <Link href="/history" className="font-semibold text-cyan-300 underline">View lesson history</Link>
                        </p>
                    )}
                </div>
            </section>

            <section className="transcript min-h-28">
                <div className="surface-card w-full px-6 py-5 text-center text-slate-200">
                    {messages.length === 0 ? (
                        <p className="text-sm text-slate-400">Your lesson transcript will appear here.</p>
                    ) : (
                        <div className="transcript-message no-scrollbar max-h-40">
                            {messages.map((message, index) => {
                                if(message.role === 'assistant') {
                                    return (
                                        <p key={index} className="text-base">
                                            {message.content}
                                        </p>
                                    )
                                }
                                return (
                                    <p key={index} className="text-sm text-cyan-300">
                                        {userName}: {message.content}
                                    </p>
                                )
                            })}
                        </div>
                    )}
                </div>
            </section>
        </section>
    )
}

export default CompanionComponent
