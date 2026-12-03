import React from 'react';
import GridBeatmapCardSkeleton from "@/components/new/beatmaps/cards/grid/grid-beatmap-card-skeleton";
import ListBeatmapCardSkeleton from "@/components/new/beatmaps/cards/list/list-beatmap-card-skeleton";

interface BeatmapsetPanelSkeletonProps {
    view?: "list" | "grid"
}

const BeatmapCardSkeleton = ({view}: BeatmapsetPanelSkeletonProps) => {
    return view === "grid" ? (
        <GridBeatmapCardSkeleton/>
    ) : (
        <ListBeatmapCardSkeleton/>
    );
};

export default BeatmapCardSkeleton;
