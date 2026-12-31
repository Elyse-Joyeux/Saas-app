'use client';

import type Vapi from "@vapi-ai/web";
import * as Sentry from "@sentry/nextjs";
import {useEffect, useRef, useState} from 'react'
import { cn, getSubjectColor, getSubjectIcon, isLightSubject } from "@/lib/utils";
import {createVapiClient} from "@/lib/actions/vapi.sdk";
import Image from "next/image";
import { Repeat } from "lucide-react";
import {Lottie, type LottieHandle} from "lottie-react";
import soundwaves from '@/constants/soundwaves.json'
import {saveLesson} from "@/lib/actions/lesson.actions";
import Link from "next/link";
import {getConversationPermissionStatus} from "@/lib/actions/companion.actions";

const assistantId = process.env.NEXT_PUBLIC_VAPI_ASSISTANT_ID || "f844b2b0-edc2-4e54-9b3b-bbb62e4ce943";

enum CallStatus {
    INACTIVE = 'INACTIVE',
    CONNECTING = 'CONNECTING',
    ACTIVE = 'ACTIVE',
    FINISHED = 'FINISHED',
}

const CompanionComponent = ({ companionId, subject, topic, name, userName, userImage, style, duration }: CompanionComponentProps) => {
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
        const vapi = createVapiClient();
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
            void saveLesson({ companionId, transcript, durationSeconds })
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
            setCallStatus(CallStatus.INACTIVE);
            Sentry.captureException(error);
            setCallError(error instanceof Error ? error.message : "Vapi could not connect to the lesson.");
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
    }, [companionId]);

    const toggleMicrophone = () => {
        const vapi = vapiRef.current;
        if (!vapi) return;
        const isMuted = vapi.isMuted();
        vapi.setMuted(!isMuted);
        setIsMuted(!isMuted)
    }

    const handleCall = async () => {
        const vapi = vapiRef.current;
        if (!vapi) return;

        setCallError(null);
        setHistoryNotice(null);
        setSavedNotice(null);
        setNeedsSubscription(false);
        setCallStatus(CallStatus.CONNECTING)

        try {
            const access = await getConversationPermissionStatus();
            if (!access.allowed) {
                setCallStatus(CallStatus.INACTIVE);
                setNeedsSubscription(access.reason === "limit" || access.reason === "subscription");
                setCallError(
                    access.reason === "limit"
                        ? "You have used all 20 conversations included in your Basic plan this month."
                        : access.reason === "history-unavailable"
                            ? "We could not verify your monthly conversation allowance because session history is unavailable."
                            : "Choose an active plan to start a lesson.",
                );
                return;
            }

            await vapi.start(assistantId, {
                variableValues: {
                    name,
                    subject,
                    topic,
                    style,
                    duration: String(duration),
                },
            });
        } catch (error) {
            setCallStatus(CallStatus.INACTIVE);
            Sentry.captureException(error);
            setCallError(error instanceof Error ? error.message : "Vapi could not connect to the lesson.");
        }
    }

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
                    {callError && <p role="alert" className="text-sm text-destructive">{callError}</p>}
                    {needsSubscription && (
                        <a href="/subscription" className="text-sm font-semibold text-cyan-300 underline">
                            View subscription plans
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
