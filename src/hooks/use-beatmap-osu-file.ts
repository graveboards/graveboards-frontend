"use client";

import useSWR from "swr";
import {getBeatmapOsuFile, type BeatmapOsuFileResult} from "@/actions/beatmaps";
import {ensureTorusFontsLoaded} from "@/lib/torus-font";

export const useBeatmapOsuFile = (
    beatmapId: number,
    snapshotNumber: number,
    enabled: boolean,
    retryNonce = 0,
) => useSWR<BeatmapOsuFileResult>(
    enabled
        ? ["beatmap-osu-file", beatmapId, snapshotNumber, retryNonce]
        : null,
    async () => {
        const [result] = await Promise.all([
            getBeatmapOsuFile(beatmapId, snapshotNumber),
            ensureTorusFontsLoaded(),
        ]);

        return result;
    },
    {
        revalidateOnFocus: false,
        shouldRetryOnError: false,
    },
);
