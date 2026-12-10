"use server";

import {verifySession} from "@/actions/session";
import {SERVER_API_URL} from "@/lib/server-api-url";
import type {Beatmap, BeatmapSnapshot} from "@/types/beatmap";
import type {BeatmapsetSnapshot} from "@/types/beatmapset";

const API_URL = SERVER_API_URL;
const FETCH_TIMEOUT_MS = 10_000;

export type BeatmapsetResult =
    | {
        ok: true;
        beatmapset: BeatmapsetSnapshot;
        histories: Record<number, BeatmapSnapshot[]>;
    }
    | { ok: false; status: number };

const beatmapsetSnapshotFields = [
    "id", "beatmapset_id", "snapshot_number", "artist", "artist_unicode", "availability", "bpm",
    "covers", "creator", "current_nominations", "deleted_at", "description", "genre", "language",
    "last_updated", "nsfw", "pack_tags", "preview_url", "ranked", "ranked_date", "rating",
    "ratings", "source", "status", "storyboard", "submitted_date", "tags", "title",
    "title_unicode", "track_id", "user_id", "video",
] as const;

const beatmapSnapshotFields = [
    "id", "beatmap_id", "user_id", "snapshot_number", "snapshot_date", "accuracy", "ar",
    "beatmapset_id", "bpm", "checksum", "count_circles", "count_sliders", "count_spinners", "cs",
    "deleted_at", "difficulty_rating", "drain", "failtimes", "hit_length", "is_scoreable",
    "last_updated", "max_combo", "mode", "mode_int", "passcount", "playcount", "ranked", "status",
    "total_length", "url", "version",
] as const;

const createBeatmapsetSnapshotQuery = () => {
    const query = new URLSearchParams();

    beatmapsetSnapshotFields.forEach((field) => {
        query.set(`include[${field}]`, "true");
    });

    query.set("include[user_profile]", "true");

    return query.toString();
};

const createBeatmapHistoryQuery = (beatmapsetId: number) => {
    const query = new URLSearchParams({
        limit: "100",
        "filters[beatmapset_id][eq]": String(beatmapsetId),
        "include[id]": "true",
        "include[beatmapset_id]": "true",
    });

    beatmapSnapshotFields.forEach((field) => {
        query.set(`include[snapshots][${field}]`, "true");
    });

    query.set("include[snapshots][beatmap_tags]", "true");
    query.set("include[snapshots][owner_profiles]", "true");

    return query.toString();
};

const BEATMAPSET_SNAPSHOT_QUERY = createBeatmapsetSnapshotQuery();

const snapshotTimestamp = (snapshot: {snapshot_date?: string; snapshot_number: number}) => {
    const timestamp = snapshot.snapshot_date ? new Date(snapshot.snapshot_date).getTime() : Number.NaN;
    return Number.isFinite(timestamp) ? timestamp : snapshot.snapshot_number;
};

export const getBeatmapset = async (id: number): Promise<BeatmapsetResult> => {
    const session = await verifySession();
    const headers: HeadersInit = {
        "Content-Type": "application/json",
    };

    if (session) {
        headers.Authorization = `Bearer ${session.token}`;
    }

    let snapshotResponse: Response;
    let beatmapsResponse: Response;

    try {
        [snapshotResponse, beatmapsResponse] = await Promise.all([
            fetch(`${API_URL}/beatmapsets/${id}/snapshots/latest?${BEATMAPSET_SNAPSHOT_QUERY}`, {
                method: "GET",
                headers,
                cache: "no-store",
                signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
            }),
            fetch(`${API_URL}/beatmaps?${createBeatmapHistoryQuery(id)}`, {
                method: "GET",
                headers,
                cache: "no-store",
                signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
            }),
        ]);
    } catch {
        return {ok: false, status: 503};
    }

    if (!snapshotResponse.ok) {
        return {ok: false, status: snapshotResponse.status};
    }

    if (!beatmapsResponse.ok) {
        return {ok: false, status: beatmapsResponse.status};
    }

    const [latestSnapshot, beatmaps] = await Promise.all([
        snapshotResponse.json() as Promise<BeatmapsetSnapshot>,
        beatmapsResponse.json() as Promise<Array<Beatmap & {snapshots?: BeatmapSnapshot[]}>>,
    ]);

    const histories = Object.fromEntries(beatmaps.map((beatmap) => [
            beatmap.id,
            [...(beatmap.snapshots ?? [])].sort((a, b) => (
                snapshotTimestamp(b) - snapshotTimestamp(a)
            )),
        ]));

    return {
        ok: true,
        beatmapset: {
            ...latestSnapshot,
            nominator_profiles: [],
            beatmap_snapshots: Object.values(histories)
                .map((snapshots) => snapshots[0])
                .filter((snapshot): snapshot is BeatmapSnapshot => Boolean(snapshot) && !snapshot.deleted_at),
        },
        histories,
    };
};
