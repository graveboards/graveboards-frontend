"use client";

import {motion, useReducedMotion} from "motion/react";
import AnimatedNumber from "@/components/new/beatmapsets/stats/animated-number";

interface BeatmapSuccessRateProps {
    passCount: number;
    playCount: number;
}

const BeatmapSuccessRate = ({passCount, playCount}: BeatmapSuccessRateProps) => {
    const reduceMotion = useReducedMotion();
    const successRate = playCount > 0 ? passCount / playCount * 100 : 0;
    const width = Math.min(100, Math.max(0, successRate));

    return (
        <div className="flex flex-col items-center gap-0.5">
            <div className="flex w-full items-center justify-between">
                <div className="shrink-0 text-tertiary-600 dark:text-tertiary-400">
                    Success Rate
                </div>
                <AnimatedNumber className="font-semibold tabular-nums" suffix="%" value={successRate}/>
            </div>

            <div className={playCount > 0 ? "h-2 w-full overflow-hidden rounded-full bg-primary-500" : "h-2 w-full overflow-hidden rounded-full bg-tertiary-200 dark:bg-tertiary-800"}>
                <motion.div
                    animate={{width: `${width}%`}}
                    className="h-full rounded-full bg-green-500"
                    initial={false}
                    transition={reduceMotion ? {duration: 0} : {
                        duration: 0.5,
                        ease: [0.22, 1, 0.36, 1],
                    }}
                />
            </div>

            <div className="w-full text-tertiary-600 dark:text-tertiary-400">
                <AnimatedNumber className="font-semibold text-black tabular-nums dark:text-white" precision={0} value={passCount}/>
                {" of "}
                <AnimatedNumber className="font-semibold text-black tabular-nums dark:text-white" precision={0} value={playCount}/>
                {` ${playCount === 1 ? "play" : "plays"}`}
            </div>
        </div>
    );
};

export default BeatmapSuccessRate;
