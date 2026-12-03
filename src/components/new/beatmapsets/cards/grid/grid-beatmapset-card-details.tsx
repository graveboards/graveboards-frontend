import {FC, useId, useMemo, useState} from "react";
import {ColorUtils} from "@/utils/color-utils";
import {BeatmapSnapshotLink, BeatmapSnapshots} from "@/components/new/beatmapsets/cards/beatmap-snapshots";
import {BeatmapsetSnapshot, GameMode} from "@/types/beatmapset";
import {BeatmapSnapshot} from "@/types/beatmap";
import RulesetIcon from "@/components/new/icons/rulesets";
import React from "react";
import {cn} from "@/lib/utils";

interface BeatmapsetDetailsProps {
    beatmapset: BeatmapsetSnapshot;
    onMouseEnter?: () => void;
    onMouseLeave?: () => void;
}

export const GridBeatmapsetCardDetails: FC<BeatmapsetDetailsProps> = ({
                                                                          beatmapset,
                                                                          onMouseEnter,
                                                                          onMouseLeave
                                                                      }) => {
    const [expanded, setExpanded] = useState(false);
    const listId = useId();
    const snapshotsByRuleset = useMemo(() => Object.entries(beatmapset.beatmap_snapshots.reduce((acc, snapshot) => {
        const ruleset = snapshot.mode;

        if (!acc[ruleset]) {
            acc[ruleset] = [];
        }

        acc[ruleset].push(snapshot);

        return acc;
    }, {} as Record<GameMode, BeatmapSnapshot[]>)), [beatmapset.beatmap_snapshots])

    if (beatmapset.beatmap_snapshots.length === 1) {
        return (
            <div className="pointer-events-auto flex w-fit max-w-full items-center gap-1 mt-2">
                <BeatmapSnapshotLink beatmap={beatmapset.beatmap_snapshots[0]} beatmapsetId={beatmapset.beatmapset_id}/>
            </div>
        );
    }

    return (
        <div
            onMouseEnter={onMouseEnter}
            onMouseLeave={onMouseLeave}
            // Hover is a mouse shortcut for the button; touch pointers only use the button.
            onPointerEnter={event => event.pointerType === "mouse" && setExpanded(true)}
            onPointerLeave={event => event.pointerType === "mouse" && setExpanded(false)}
            className={cn(
                "pointer-events-none hover:pointer-events-auto flex min-w-0 max-w-full flex-col mt-2 transition-[gap] duration-300 ease-out group/beatmapset-details",
                expanded ? "gap-2" : "gap-0 delay-300",
            )}
        >
            <button
                type="button"
                onClick={() => setExpanded(value => !value)}
                aria-expanded={expanded}
                aria-controls={listId}
                aria-label={`Show ${beatmapset.beatmap_snapshots.length} difficulties`}
                className="pointer-events-auto flex w-fit max-w-full cursor-pointer items-center gap-1 self-start rounded outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500">
                {snapshotsByRuleset.length > 1 ?
                    snapshotsByRuleset.map(([ruleset, snapshots]) => (
                        <span key={ruleset} className="flex items-center mr-1">
                            <span className="flex text-sm shrink-0 text-tertiary-600 dark:text-tertiary-400">
                                <RulesetIcon ruleset={ruleset as GameMode}/>
                            </span>

                            <span className="text-xs ml-1 text-tertiary-600 dark:text-tertiary-400">
                                {snapshots.length}
                            </span>
                        </span>
                    )) :
                    snapshotsByRuleset.map(([ruleset, snapshots]) => (
                        <React.Fragment key={ruleset}>
                            <span className="flex text-sm shrink-0 text-tertiary-600 dark:text-tertiary-400">
                                <RulesetIcon ruleset={ruleset as GameMode}/>
                            </span>

                            <span className="flex items-center gap-0.5">
                                {[...snapshots]
                                    .sort((a, b) => a.difficulty_rating - b.difficulty_rating)
                                    .slice(0, 14)
                                    .map((beatmap, index) => (
                                        <span key={index} className="w-1.5 h-4 bg-gray-500 rounded-full"
                                             style={{backgroundColor: ColorUtils.forStarRating(beatmap.difficulty_rating)}}></span>
                                    ))
                                }

                                {snapshots.length > 14 && (
                                    <span className="text-xs ml-1 text-tertiary-600 dark:text-tertiary-400">
                                        +{snapshots.length - 14}
                                    </span>
                                )}
                            </span>
                        </React.Fragment>
                    ))
                }

            </button>

            {/* `invisible` keeps the collapsed links out of the tab order. */}
            <div
                id={listId}
                className={cn(
                    "pointer-events-auto grid transition-[grid-template-rows,visibility] duration-500 ease-in-out group-hover/beatmapset-details:delay-300",
                    expanded ? "visible grid-rows-[1fr]" : "invisible grid-rows-[0fr]",
                )}>
                <div className="overflow-hidden">
                    <BeatmapSnapshots
                        beatmapsetId={beatmapset.beatmapset_id}
                        snapshots={beatmapset.beatmap_snapshots}
                    />
                </div>
            </div>
        </div>
    )
}
