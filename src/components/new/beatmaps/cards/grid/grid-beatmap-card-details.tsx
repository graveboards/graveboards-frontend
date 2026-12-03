import {FC} from "react";
import {BeatmapSnapshotLink} from "@/components/new/beatmapsets/cards/beatmap-snapshots";
import {BeatmapSnapshot} from "@/types/beatmap";
import React from "react";

interface BeatmapDetailsProps {
    beatmap: BeatmapSnapshot;
    onMouseEnter?: () => void;
    onMouseLeave?: () => void;
}

export const GridBeatmapCardDetails: FC<BeatmapDetailsProps> = ({
                                                                       beatmap,
                                                                       onMouseEnter,
                                                                       onMouseLeave
                                                                   }) => {
    return (
        <div
            onMouseEnter={onMouseEnter}
            onMouseLeave={onMouseLeave}
            className="pointer-events-auto flex w-fit max-w-full mt-2"
        >
            <BeatmapSnapshotLink beatmap={beatmap}/>
        </div>
    )
}
