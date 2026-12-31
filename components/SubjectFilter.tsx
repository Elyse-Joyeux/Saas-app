"use client";

import { useState } from "react";
import { subjects } from "@/constants";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

const SubjectFilter = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const query = searchParams.get("subject") || "";

  const [subject, setSubject] = useState(query || "all");

  return (
    <select
      aria-label="Filter companions by subject"
      className="input h-11 min-w-40 capitalize"
      value={subject}
      onChange={(event) => {
        const nextSubject = event.target.value;
        setSubject(nextSubject);
        const params = new URLSearchParams(searchParams.toString());
        if (nextSubject === "all") params.delete("subject");
        else params.set("subject", nextSubject);
        const queryString = params.toString();
        router.replace(queryString ? `${pathname}?${queryString}` : pathname, { scroll: false });
      }}
    >
      <option value="all">Select subject</option>
      {subjects.map((subjectOption) => (
        <option key={subjectOption} value={subjectOption}>
          {subjectOption}
        </option>
      ))}
    </select>
  );
};

export default SubjectFilter;
