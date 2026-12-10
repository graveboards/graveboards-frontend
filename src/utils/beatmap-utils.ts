import {BeatmapSnapshot} from "@/types/beatmap";
import {GameMode} from "@/types/beatmapset";
import {User} from "@/types/user";

/**
 * Calculates the recommended difficulty star rating based on user pp.
 * Formula used by osu!: pow(pp, 0.4) * 0.195
 */
export function calculateRecommendedStarRating(pp?: number | null): number | null {
    if (pp === undefined || pp === null || pp <= 0 || Number.isNaN(pp)) {
        return null;
    }
    return Math.pow(pp, 0.4) * 0.195;
}

/**
 * Finds the closest beatmap difficulty matching the user's recommended star rating.
 * If no recommended star rating is available, falls back to the lowest difficulty.
 */
export function getRecommendedBeatmap(
    beatmaps: BeatmapSnapshot[],
    user?: User | null
): BeatmapSnapshot | undefined {
    if (!beatmaps || beatmaps.length === 0) {
        return undefined;
    }

    const sortedBeatmaps = [...beatmaps].sort(
        (a, b) => a.difficulty_rating - b.difficulty_rating
    );

    const pp = user?.profile?.statistics?.pp;
    const targetSr = calculateRecommendedStarRating(pp);
    const playmode = user?.profile?.playmode;
    const modeBeatmaps = playmode
        ? sortedBeatmaps.filter((beatmap) => beatmap.mode === playmode)
        : sortedBeatmaps;
    const candidates = modeBeatmaps.length > 0 ? modeBeatmaps : sortedBeatmaps;

    if (targetSr === null) {
        return candidates[0];
    }

    let closest = candidates[0];
    let minDiff = Math.abs(candidates[0].difficulty_rating - targetSr);

    for (let i = 1; i < candidates.length; i++) {
        const diff = Math.abs(candidates[i].difficulty_rating - targetSr);
        if (diff < minDiff) {
            minDiff = diff;
            closest = candidates[i];
        }
    }

    return closest;
}

/**
 * Finds a beatmap snapshot by its snapshot id or osu beatmap_id.
 */
export function findBeatmapById(
    beatmaps: BeatmapSnapshot[],
    beatmapId?: number | null
): BeatmapSnapshot | undefined {
    if (beatmapId === undefined || beatmapId === null || Number.isNaN(beatmapId)) {
        return undefined;
    }

    return beatmaps.find(
        (b) => b.id === beatmapId || b.beatmap_id === beatmapId
    );
}

export function getBeatmapsetPath(beatmapsetId: number): string {
    return `/beatmapsets/${beatmapsetId}`;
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

export function parseBeatmapHash(hash: string): {beatmapId?: number; mode: GameMode} | undefined {
    const [modeValue, beatmapIdValue] = hash.replace(/^#/, "").split("/");
    const mode = Object.values(GameMode).find((value) => value === modeValue);

    if (!mode) {
        return undefined;
    }

    if (beatmapIdValue === undefined) {
        return {mode};
    }

    const beatmapId = Number(beatmapIdValue);

    return Number.isInteger(beatmapId) && beatmapId > 0
        ? {beatmapId, mode}
        : undefined;
}
