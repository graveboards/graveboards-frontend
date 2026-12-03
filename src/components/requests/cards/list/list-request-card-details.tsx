import type {FC} from "react";
import {MdRadioButtonChecked} from "react-icons/md";
import {BeatmapSnapshotLink} from "@/components/new/beatmapsets/cards/beatmap-snapshots";
import type {BeatmapsetSnapshot} from "@/types/beatmapset";
import {ColorUtils} from "@/utils/color-utils";

interface ListRequestCardDetailsProps {
    beatmapset?: BeatmapsetSnapshot;
    beatmapsetId: number;
}

export const ListRequestCardDetails: FC<ListRequestCardDetailsProps> = ({beatmapset, beatmapsetId}) => {
    const snapshots = beatmapset?.beatmap_snapshots ?? [];

    if (snapshots.length === 1) {
        return (
            <div className="flex min-w-0">
                <BeatmapSnapshotLink beatmap={snapshots[0]} beatmapsetId={beatmapsetId}/>
            </div>
        );
    }

    return (
        <div className="flex min-w-0 flex-col gap-0 transition-[gap] duration-300 delay-300 ease-out group hover:gap-2 hover:delay-0">
            <div className="flex items-center gap-1 self-stretch">
                <MdRadioButtonChecked className="size-4 shrink-0 text-tertiary-600 dark:text-tertiary-400"/>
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
            </div>
        </div>
    );
};
