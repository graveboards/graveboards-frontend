import {StatusBadge, type StatusBadgeOptions} from "@/components/ui/status-badge";
import {cn} from "@/lib/utils";
import type {BeatmapsetSnapshotStatus} from "@/types/beatmapset";
import {getBeatmapStatusPresentation} from "./beatmap-status";

interface BeatmapStatusBadgeProps extends StatusBadgeOptions {
    status: BeatmapsetSnapshotStatus;
}

export default function BeatmapStatusBadge({status, className, ...props}: BeatmapStatusBadgeProps) {
    const presentation = getBeatmapStatusPresentation(status);
    return <StatusBadge {...presentation} {...props} className={cn(presentation.className, className)}/>;
}
