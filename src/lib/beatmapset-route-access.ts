import "server-only";

import {cache} from "react";
import {notFound} from "next/navigation";
import {fetchUser} from "@/actions/auth";
import {getBeatmapset} from "@/actions/beatmapsets";

export const getBeatmapsetRouteAccess = cache(async (beatmapsetId: number) => {
    const result = await getBeatmapset(beatmapsetId);

    if (!result.ok) {
        if (result.status === 403 || result.status === 404) {
            notFound();
        }

        throw new Error(`Failed to load beatmapset ${beatmapsetId}: backend returned ${result.status}.`);
    }

    let user = undefined;
    try {
        user = await fetchUser();
    } catch {
        // Keep public beatmapset pages accessible even if session hydration fails.
    }

    return {
        beatmapset: result.beatmapset,
        histories: result.histories,
        user,
    };
});
