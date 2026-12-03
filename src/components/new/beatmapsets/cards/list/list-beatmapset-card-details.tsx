import {Fragment, useMemo, type FC} from "react";
import {BeatmapSnapshotLink} from "@/components/new/beatmapsets/cards/beatmap-snapshots";
import RulesetIcon from "@/components/new/icons/rulesets";
import type {BeatmapSnapshot} from "@/types/beatmap";
import type {BeatmapsetSnapshot, GameMode} from "@/types/beatmapset";
import {ColorUtils} from "@/utils/color-utils";

interface ListBeatmapsetCardDetailsProps {
    beatmapset: BeatmapsetSnapshot;
}

export const ListBeatmapsetCardDetails: FC<ListBeatmapsetCardDetailsProps> = ({beatmapset}) => {
    const singleSnapshot = beatmapset.beatmap_snapshots.length === 1 ? beatmapset.beatmap_snapshots[0] : undefined;
    const snapshotsByRuleset = useMemo(() => Object.entries(beatmapset.beatmap_snapshots.reduce((acc, snapshot) => {
        const ruleset = snapshot.mode;
        if (!acc[ruleset]) acc[ruleset] = [];
        acc[ruleset].push(snapshot);
        return acc;
    }, {} as Record<GameMode, BeatmapSnapshot[]>)), [beatmapset.beatmap_snapshots]);

    if (singleSnapshot) {
        return <BeatmapSnapshotLink beatmap={singleSnapshot} beatmapsetId={beatmapset.beatmapset_id}/>;
    }

    return (
        <div className="flex flex-col gap-0 transition-[gap] duration-300 delay-300 ease-out group hover:gap-2 hover:delay-0">
            <div className="flex items-center gap-1 self-stretch">
                {snapshotsByRuleset.length > 1 ? (
                    snapshotsByRuleset.map(([ruleset, snapshots]) => (
                        <Fragment key={ruleset}>
                            <div className="text-sm shrink-0 text-tertiary-600 dark:text-tertiary-400">
                                <RulesetIcon ruleset={ruleset as GameMode}/>
                            </div>
                            <div className="text-xs ml-1 text-tertiary-600 dark:text-tertiary-400">
                                {snapshots.length}
                            </div>
                        </Fragment>
                    ))
                ) : (
                    snapshotsByRuleset.map(([ruleset, snapshots]) => (
                        <Fragment key={ruleset}>
                            <div className="text-sm shrink-0 text-tertiary-600 dark:text-tertiary-400">
                                <RulesetIcon ruleset={ruleset as GameMode}/>
                            </div>
                            <div className="flex items-center gap-0.5">
                                {[...snapshots]
                                    .sort((a, b) => a.difficulty_rating - b.difficulty_rating)
                                    .slice(0, 6)
                                    .map(beatmap => (
                                        <div key={`${beatmap.beatmap_id}:${beatmap.snapshot_number}`} className="w-1.5 h-4 bg-gray-500 rounded-full"
                                            style={{backgroundColor: ColorUtils.forStarRating(beatmap.difficulty_rating)}}/>
                                    ))}
                                {snapshots.length > 6 && (
                                    <div className="text-xs ml-1 text-tertiary-600 dark:text-tertiary-400">
                                        +{snapshots.length - 6}
                                    </div>
                                )}
                            </div>
                        </Fragment>
                    ))
                )}
            </div>
        </div>
    );
};
