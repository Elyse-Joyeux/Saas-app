"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Search } from "lucide-react";

const SearchInput = () => {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const query = searchParams.get("topic") || "";

  const [searchQuery, setSearchQuery] = useState(query);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      const value = searchQuery.trim();
      if (value) params.set("topic", value);
      else params.delete("topic");

      const queryString = params.toString();
      router.replace(queryString ? `${pathname}?${queryString}` : pathname, { scroll: false });
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, router, searchParams, pathname]);

  return (
    <div className="flex h-11 items-center gap-2 rounded-[0.8rem] border border-white/10 bg-[#040a28] px-4">
      <Search className="size-4 text-slate-400" aria-hidden="true" />
      <input
        placeholder="Search your companions..."
        className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        aria-label="Search companions"
      />
    </div>
  );
};
export default SearchInput;
