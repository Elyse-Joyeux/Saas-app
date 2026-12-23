"use client";
import React, { useState } from "react";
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
            className="input h-10 rounded-md border border-input bg-background px-3 text-sm capitalize"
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
            <option value="all">All subjects</option>
            {subjects.map((subject) => (
                <option key={subject} value={subject}>{subject}</option>
            ))}
        </select>
    );
};

export default SubjectFilter;
