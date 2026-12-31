import Image from "next/image";

// Subject icons arranged around the Mentoro mark, as in the dashboard CTA and limit screen.
const tiles = [
  { src: "/icons/science.svg", tone: "violet" },
  { src: "/images/logo.svg", featured: true },
  { src: "/icons/coding.svg", tone: "cyan" },
  { src: "/icons/maths.svg", tone: "cyan" },
  { src: "/icons/language.svg", tone: "violet" },
  { src: "/icons/history.svg", tone: "white" },
] as const;

const tone = {
  violet: "[filter:brightness(0)_saturate(100%)_invert(72%)_sepia(28%)_saturate(1200%)_hue-rotate(205deg)]",
  cyan: "[filter:brightness(0)_saturate(100%)_invert(80%)_sepia(60%)_saturate(2500%)_hue-rotate(145deg)]",
  white: "brightness-0 invert",
};

export default function FeatureIconGrid({ compact = false }: { compact?: boolean }) {
  return (
    <div className="grid grid-cols-3 items-center justify-items-center gap-x-6 gap-y-5 py-2" aria-hidden="true">
      {tiles.map((tile) =>
        "featured" in tile ? (
          <span
            key={tile.src}
            className={`row-span-1 flex items-center justify-center rounded-2xl border border-cyan-300/40 bg-[#040a28] ${
              compact ? "size-16" : "size-20"
            }`}
          >
            <Image src={tile.src} alt="" width={compact ? 40 : 48} height={compact ? 40 : 48} />
          </span>
        ) : (
          <span
            key={tile.src}
            className="flex size-12 items-center justify-center rounded-xl border border-white/10 bg-[#0f1838]"
          >
            <Image src={tile.src} alt="" width={20} height={20} className={tone[tile.tone]} />
          </span>
        ),
      )}
    </div>
  );
}
