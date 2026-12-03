import {BeatmapsetSnapshotRanked, type BeatmapsetSnapshot} from "@/types/beatmapset";

const rankedDateLabels: Partial<Record<BeatmapsetSnapshotRanked, string>> = {
    [BeatmapsetSnapshotRanked.Ranked]: "Ranked",
    [BeatmapsetSnapshotRanked.Approved]: "Approved",
    [BeatmapsetSnapshotRanked.Qualified]: "Qualified",
    [BeatmapsetSnapshotRanked.Loved]: "Loved",
};

export const getBeatmapsetStatusDate = (
    beatmapset: Pick<BeatmapsetSnapshot, "ranked" | "ranked_date" | "last_updated">,
) => {
    const rankedDateLabel = rankedDateLabels[beatmapset.ranked];

    return rankedDateLabel && beatmapset.ranked_date
        ? {label: rankedDateLabel, value: beatmapset.ranked_date}
        : {label: "Updated", value: beatmapset.last_updated};
};
