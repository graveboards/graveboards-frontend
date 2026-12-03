import {BeatmapSnapshot} from "@/types/beatmap";

export function getBeatmapsetPath(beatmapsetId: number): string {
    return `https://osu.ppy.sh/beatmapsets/${beatmapsetId}`;
}

export function getUserProfilePath(userId?: number | null): string {
    return userId !== undefined && userId !== null
        ? `https://osu.ppy.sh/users/${userId}`
        : "https://osu.ppy.sh/users";
}

export function getBeatmapPath(beatmap: BeatmapSnapshot, parentBeatmapsetId?: number): string {
    const beatmapsetId = parentBeatmapsetId
        ?? beatmap.beatmapset_id
        ?? beatmap.beatmapset_snapshots?.[0]?.beatmapset_id;

    if (beatmapsetId === undefined) {
        return "/beatmaps";
    }

    const beatmapId = beatmap.beatmap_id ?? beatmap.id;

    return `${getBeatmapsetPath(beatmapsetId)}#${beatmap.mode}/${beatmapId}`;
}
