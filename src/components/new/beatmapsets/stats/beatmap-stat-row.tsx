"use client";

import type {ReactNode} from "react";
import {motion, useReducedMotion} from "motion/react";
import AnimatedNumber from "@/components/new/beatmapsets/stats/animated-number";

interface BeatmapStatRowProps {
    label: ReactNode;
    value: number;
    max: number;
    precision?: number;
}

const BeatmapStatRow = ({label, value, max, precision = 2}: BeatmapStatRowProps) => {
    const reduceMotion = useReducedMotion();
    const width = Math.min(100, Math.max(0, value / max * 100));

    return (
        <div className="flex items-center gap-2">
            <div className="flex w-40 shrink-0 justify-between gap-2 sm:w-48 2xl:w-64">
                <div className="min-w-0 text-tertiary-600 dark:text-tertiary-400">
                    {label}
                </div>
                <AnimatedNumber className="font-semibold tabular-nums" precision={precision} value={value}/>
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-tertiary-100 dark:bg-tertiary-900">
                <motion.div
                    animate={{width: `${width}%`}}
                    className="h-full rounded-full bg-primary-500"
                    initial={false}
                    transition={reduceMotion ? {duration: 0} : {
                        duration: 0.5,
                        ease: [0.22, 1, 0.36, 1],
                    }}
                />
            </div>
        </div>
    );
};

export default BeatmapStatRow;
