import type {FC} from "react";
import {BeatmapSnapshotLink} from "@/components/new/beatmapsets/cards/beatmap-snapshots";
import type {BeatmapSnapshot} from "@/types/beatmap";

interface ListBeatmapCardDetailsProps {
    beatmap: BeatmapSnapshot;
}

export const ListBeatmapCardDetails: FC<ListBeatmapCardDetailsProps> = ({beatmap}) => {
    return <BeatmapSnapshotLink beatmap={beatmap}/>;
};
