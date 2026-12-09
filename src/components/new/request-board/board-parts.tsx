"use client";

import type {FC} from "react";
import {cn} from "@/lib/utils";

/** A request count; a dash while the totals load. */
export const Count: FC<{value: number | undefined; className?: string}> = ({value, className}) => (
    <span className={cn("tabular-nums", className)} aria-label={value === undefined ? "Loading count" : `${value} requests`}>
        {value ?? "–"}
    </span>
);
