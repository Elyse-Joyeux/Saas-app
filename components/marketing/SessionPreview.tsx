import { Clock, Mic, Repeat } from "lucide-react";
import Image from "next/image";
import { getSubjectBadgeClass } from "@/lib/utils";

export default function SessionPreview() {
  return (
    <div className="surface-card p-4 sm:p-5" aria-hidden="true">
      <div className="surface-card mb-4 flex items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-3">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-violet-600">
            <Image src="/icons/science.svg" alt="" width={24} height={24} className="brightness-0 invert" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-lg font-bold text-white">Neura the Brainy Explorer</p>
              <span className={`subject-badge ${getSubjectBadgeClass("science")}`}>Science</span>
            </div>
            <p className="text-sm text-slate-400">Topic: Neural Networks of the Brain</p>
          </div>
        </div>
        <div className="hidden items-center gap-2 text-cyan-300 sm:flex">
          <Clock className="size-4" />
          <span className="font-semibold">45 mins</span>
        </div>
      </div>
      <div className="flex flex-col gap-4 lg:flex-row">
        <div className="companion-section min-h-56 w-full py-10 lg:w-2/3">
          <div className="flex size-24 items-center justify-center rounded-2xl bg-violet-600">
            <Image src="/icons/science.svg" alt="" width={40} height={40} className="brightness-0 invert" />
          </div>
          <p className="text-xl font-bold text-white">Neura the Brainy Explorer</p>
          <div className="flex items-end gap-1" aria-hidden="true">
            {[10, 18, 28, 16, 12].map((h, i) => (
              <span
                key={i}
                className="w-1.5 rounded-full bg-linear-to-t from-violet-500 to-cyan-300"
                style={{ height: h }}
              />
            ))}
          </div>
        </div>
        <div className="flex w-full flex-col gap-3 lg:w-1/3">
          <div className="flex flex-col items-center gap-3 rounded-[1.1rem] border border-white/10 bg-[#0f1838] py-6">
            <div className="flex size-20 items-center justify-center rounded-2xl bg-violet-500/30 text-2xl font-bold text-white">
              M
            </div>
            <p className="font-semibold text-white">You</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="btn-mic pointer-events-none py-4">
              <Mic className="size-4" />
              <span className="text-xs">Turn off mic</span>
            </div>
            <div className="btn-mic pointer-events-none py-4">
              <Repeat className="size-4" />
              <span className="text-xs">Repeat</span>
            </div>
          </div>
          <div className="pointer-events-none rounded-xl bg-red-600 py-3 text-center text-sm font-semibold text-white">
            End Lesson
          </div>
        </div>
      </div>
      <p className="surface-card mt-4 px-4 py-4 text-center text-sm text-slate-300">
        Neural networks of the brain are made up of billions of neurons that communicate through electrical and chemical
        signals.
      </p>
    </div>
  );
}
