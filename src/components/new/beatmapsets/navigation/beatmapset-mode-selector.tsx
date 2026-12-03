"use client";

import RulesetIcon from "@/components/new/icons/rulesets";
import {Tooltip, TooltipContent, TooltipTrigger} from "@/components/ui/tooltip";
import {cn} from "@/lib/utils";
import type {BeatmapSnapshot} from "@/types/beatmap";
import {GameMode} from "@/types/beatmapset";

interface BeatmapsetModeSelectorProps {
    activeMode: GameMode;
    beatmaps: BeatmapSnapshot[];
    onSelectMode: (mode: GameMode) => void;
}

const modes = [GameMode.Osu, GameMode.Taiko, GameMode.Fruits, GameMode.Mania];

const modeLabels: Record<GameMode, string> = {
    [GameMode.Osu]: "osu!",
    [GameMode.Taiko]: "osu!taiko",
    [GameMode.Fruits]: "osu!catch",
    [GameMode.Mania]: "osu!mania",
};

const BeatmapsetModeSelector = ({
    activeMode,
    beatmaps,
    onSelectMode,
}: BeatmapsetModeSelectorProps) => {
    const modeCounts = modes.reduce<Record<GameMode, number>>((counts, mode) => {
        counts[mode] = beatmaps.filter((beatmap) => beatmap.mode === mode).length;
        return counts;
    }, {
        [GameMode.Osu]: 0,
        [GameMode.Taiko]: 0,
        [GameMode.Fruits]: 0,
        [GameMode.Mania]: 0,
    });

    return (
        <div aria-label="Game mode" className="flex items-center gap-2 sm:gap-5" role="tablist">
            {modes.map((mode) => {
                const count = modeCounts[mode];
                const isActive = mode === activeMode;
                const isDisabled = count === 0;

                return (
                    <Tooltip key={mode}>
                        <TooltipTrigger asChild>
                            <button
                                aria-label={modeLabels[mode]}
                                aria-selected={isActive}
                                className={cn(
                                    "flex h-8 items-center gap-1 text-2xl transition-colors",
                                    isActive && "font-bold text-primary-500",
                                    !isActive && !isDisabled
                                        && "text-tertiary-600 hover:text-primary-500 dark:text-tertiary-400",
                                    isDisabled && "cursor-default text-tertiary-300 dark:text-tertiary-700",
                                )}
                                disabled={isDisabled}
                                onClick={() => {
                                    if (!isActive) {
                                        onSelectMode(mode);
                                    }
                                }}
                                role="tab"
                                type="button"
                            >
                                <RulesetIcon ruleset={mode}/>
                                {count > 0 && (
                                    <span className="rounded bg-tertiary-200 px-1.5 py-0.5 text-[10px] leading-none font-bold text-tertiary-600 dark:bg-tertiary-800 dark:text-tertiary-300">
                                        {count}
                                    </span>
                                )}
                            </button>
                        </TooltipTrigger>
                        {!isDisabled && <TooltipContent>{modeLabels[mode]}</TooltipContent>}
                    </Tooltip>
                );
            })}
        </div>
    );
};

export default BeatmapsetModeSelector;
