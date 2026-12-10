import type {FC} from "react";
import {notFound, permanentRedirect} from "next/navigation";
import {getBeatmapsetRouteAccess} from "@/lib/beatmapset-route-access";
import {findBeatmapById, getBeatmapPath} from "@/utils/beatmap-utils";

interface BeatmapPageParams {
    params: Promise<{id: string; beatmapId: string}>;
}

const BeatmapPage: FC<BeatmapPageParams> = async ({params}) => {
    const resolvedParams = await params;
    const id = Number(resolvedParams.id);
    const beatmapId = Number(resolvedParams.beatmapId);

    if (!Number.isInteger(id) || id < 0 || !Number.isInteger(beatmapId) || beatmapId < 0) {
        notFound();
    }

    const {beatmapset} = await getBeatmapsetRouteAccess(id);
    const beatmap = findBeatmapById(beatmapset.beatmap_snapshots, beatmapId);

    if (!beatmap) {
        notFound();
    }

    // Permanent, so search engines index the beatmapset page rather than this alias.
    permanentRedirect(getBeatmapPath(beatmap, id));
};

export default BeatmapPage;
