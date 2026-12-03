import {FC} from "react";
import {ColorUtils} from "@/utils/color-utils";
import {BeatmapSnapshot} from "@/types/beatmap";
import RulesetIcon from "@/components/new/icons/rulesets";
import Link from "next/link";
import {getBeatmapPath} from "@/utils/beatmap-utils";

interface BeatmapSnapshotsProps {
    beatmapsetId: number;
    snapshots: BeatmapSnapshot[];
}

export const BeatmapSnapshots: FC<BeatmapSnapshotsProps> = ({beatmapsetId, snapshots}) => {
    return (
        <div className="flex flex-col gap-1 overflow-y-scroll snap-y max-h-24">
            {[...snapshots]
                .sort((a, b) => b.difficulty_rating - a.difficulty_rating)
                .map((beatmap, index) => (
                    <BeatmapSnapshotLink key={index} beatmap={beatmap} beatmapsetId={beatmapsetId}/>
                ))}
        </div>
    )
};

export const BeatmapSnapshotLink = ({beatmap, beatmapsetId}: {
    beatmap: BeatmapSnapshot;
    beatmapsetId?: number;
}) => {
    return (
        <div className="snap-start flex items-center gap-1 flex-1 shrink-0 overflow-x-hidden text-xs">
            <div className="text-sm shrink-0 text-tertiary-600 dark:text-tertiary-400">
                <RulesetIcon ruleset={beatmap.mode}/>
            </div>
            <div
                className="px-2 rounded-full font-semibold whitespace-nowrap select-none"
                style={{
                    backgroundColor: ColorUtils.forStarRating(beatmap.difficulty_rating),
                    color: ColorUtils.forStarRatingText(beatmap.difficulty_rating)
                }}
            >
                ★ {beatmap.difficulty_rating.toFixed(2)}
            </div>
            <Link
                href={getBeatmapPath(beatmap, beatmapsetId)}
                target="_blank"
                rel="noopener noreferrer"
                className="pointer-events-auto truncate hover:underline"
            >
                {beatmap.version}
            </Link>
        </div>
    )
}
