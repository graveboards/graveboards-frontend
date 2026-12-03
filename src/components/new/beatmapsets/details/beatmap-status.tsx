import {MdCheck, MdFavorite, MdKeyboardDoubleArrowUp, MdQuestionMark} from "react-icons/md";
import type {StatusBadgePresentation} from "@/components/ui/status-badge";
import type {BeatmapsetSnapshotStatus} from "@/types/beatmapset";

type NormalizedBeatmapStatus = Lowercase<BeatmapsetSnapshotStatus>;

const beatmapStatusPresentation: Record<NormalizedBeatmapStatus, StatusBadgePresentation> = {
    graveyard: {label: "Graveyard", icon: <MdQuestionMark/>, className: "bg-beatmap-status-graveyard text-beatmap-status-graveyard-text"},
    wip: {label: "WIP", icon: <MdQuestionMark/>, className: "bg-beatmap-status-wip text-beatmap-status-text"},
    pending: {label: "Pending", icon: <MdQuestionMark/>, className: "bg-beatmap-status-pending text-beatmap-status-text"},
    qualified: {label: "Qualified", icon: <MdCheck/>, className: "bg-beatmap-status-qualified text-beatmap-status-text"},
    ranked: {label: "Ranked", icon: <MdKeyboardDoubleArrowUp/>, className: "bg-beatmap-status-ranked text-beatmap-status-text"},
    approved: {label: "Approved", icon: <MdCheck/>, className: "bg-beatmap-status-approved text-beatmap-status-text"},
    loved: {label: "Loved", icon: <MdFavorite/>, className: "bg-beatmap-status-loved text-beatmap-status-text"},
};

export function getBeatmapStatusPresentation(status: BeatmapsetSnapshotStatus): StatusBadgePresentation {
    return beatmapStatusPresentation[status.toLowerCase() as NormalizedBeatmapStatus] ?? {
        ...beatmapStatusPresentation.graveyard,
        label: status,
    };
}
