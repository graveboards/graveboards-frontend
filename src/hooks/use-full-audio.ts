"use client";

import {useEffect, useRef, useState} from "react";

type FullAudioState = "idle" | "pending" | "ready" | "unavailable";

interface FullAudio {
    beatmapsetId: number;
    /** Set once the server has the whole song cached. */
    url: string | null;
    preparing: boolean;
}

const DEFAULT_RETRY_SECONDS = 2;

const wait = (milliseconds: number, signal: AbortSignal) => new Promise<void>((resolve, reject) => {
    if (signal.aborted) {
        reject(signal.reason);
        return;
    }

    const onAbort = () => {
        window.clearTimeout(timeout);
        reject(signal.reason);
    };
    const timeout = window.setTimeout(() => {
        signal.removeEventListener("abort", onAbort);
        resolve();
    }, milliseconds);

    signal.addEventListener("abort", onAbort, {once: true});
});

/**
 * Asks the server for the whole song of a beatmapset and reports its URL once it can be played.
 * The server prepares it in the background, so the preview clip keeps playing until then.
 */
export const useFullAudio = (beatmapsetId: number | undefined, beatmapId: number | undefined, enabled: boolean) => {
    const [fullAudio, setFullAudio] = useState<FullAudio | null>(null);
    // The song is cached per beatmapset, so another difficulty of the same set must not ask again.
    const beatmapIdRef = useRef(beatmapId);
    beatmapIdRef.current = beatmapId;

    useEffect(() => {
        if (!enabled || !beatmapsetId || !beatmapIdRef.current) {
            return;
        }

        const controller = new AbortController();
        const {signal} = controller;
        const audioUrl = `/api/v1/beatmapsets/${beatmapsetId}/audio?beatmap_id=${beatmapIdRef.current}`;
        const readState = async (): Promise<FullAudioState> => {
            const response = await fetch(`/api/v1/beatmapsets/${beatmapsetId}/audio/status`, {signal, cache: "no-store"});

            return response.ok ? (await response.json()).state : "unavailable";
        };
        const prepare = async () => {
            let state = await readState();
            let retrySeconds = DEFAULT_RETRY_SECONDS;

            // Only the audio endpoint starts the preparation, so it is called when nothing is cached or running.
            if (state === "idle") {
                const response = await fetch(audioUrl, {signal, cache: "no-store"});

                if (response.status === 202) {
                    retrySeconds = (await response.json()).retry_after ?? DEFAULT_RETRY_SECONDS;
                    state = "pending";
                } else {
                    // The player downloads the file itself, so this copy is dropped.
                    await response.body?.cancel();
                    state = response.ok ? "ready" : "unavailable";
                }
            }

            if (state === "pending") {
                setFullAudio({beatmapsetId, url: null, preparing: true});
            }

            while (state === "pending") {
                await wait(retrySeconds * 1000, signal);
                state = await readState();
            }

            setFullAudio({beatmapsetId, url: state === "ready" ? audioUrl : null, preparing: false});
        };

        // Any failure leaves the preview clip in place. A newer request owns the state after an abort.
        prepare().catch(() => {
            if (!signal.aborted) {
                setFullAudio({beatmapsetId, url: null, preparing: false});
            }
        });
        return () => {
            controller.abort();
            setFullAudio(null);
        };
    }, [beatmapsetId, enabled]);

    const active = Boolean(enabled && beatmapsetId && beatmapId);
    const current = active && fullAudio?.beatmapsetId === beatmapsetId ? fullAudio : null;

    return {
        url: current?.url ?? null,
        preparing: current?.preparing ?? false,
        loading: active && (current === null || current.preparing),
    };
};
