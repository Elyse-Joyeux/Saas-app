import Image from "next/image";
import Link from "next/link";

type BrandProps = {
  href?: string;
  size?: number;
};

export default function Brand({ href = "/", size = 36 }: BrandProps) {
  const mark = (
    <span className="flex items-center gap-2.5">
      <Image src="/images/logo.svg" alt="" width={size} height={size} className="rounded-lg" />
      <span className="text-lg font-semibold tracking-tight text-white">Mentoro</span>
    </span>
  );

  if (!href) return mark;

  return (
    <Link href={href} className="inline-flex items-center" aria-label="Mentoro home">
      {mark}
    </Link>
  );
}
