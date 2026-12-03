import type {ReactNode} from "react";
import {notFound} from "next/navigation";
import {getBeatmapsetRouteAccess} from "@/lib/beatmapset-route-access";
import BeatmapsetNavigation from "@/components/new/beatmapsets/navigation/beatmapset-navigation";

interface BeatmapsetLayoutProps {
    children: ReactNode;
    params: Promise<{id: string}>;
}

const BeatmapsetLayout = async ({children, params}: BeatmapsetLayoutProps) => {
    const beatmapsetId = Number((await params).id);

    if (!Number.isInteger(beatmapsetId) || beatmapsetId < 0) {
        notFound();
    }

    await getBeatmapsetRouteAccess(beatmapsetId);

    return (
        <>
            <BeatmapsetNavigation beatmapsetId={beatmapsetId}/>
            {children}
        </>
    );
};

export default BeatmapsetLayout;
