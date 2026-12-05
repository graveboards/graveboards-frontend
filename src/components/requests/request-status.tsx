import {
    MdBlock,
    MdChatBubble,
    MdCheck,
    MdClose,
    MdKeyboardDoubleArrowUp,
    MdPause,
    MdQuestionMark,
    MdSchedule,
    MdThumbUp,
} from "react-icons/md";
import type {StatusBadgePresentation} from "@/components/ui/status-badge";
import {RequestStatuses, type RequestStatus} from "@/types/request";

const requestStatusPresentation: Record<RequestStatus, StatusBadgePresentation> = {
    [RequestStatuses.Pending]: {label: "Pending", icon: <MdSchedule/>, className: "bg-request-pending text-white"},
    [RequestStatuses.OnHold]: {label: "On Hold", icon: <MdPause/>, className: "bg-request-on-hold text-white"},
    [RequestStatuses.Accepted]: {label: "Accepted", icon: <MdCheck/>, className: "bg-request-accepted text-white"},
    [RequestStatuses.Modded]: {label: "Modded", icon: <MdChatBubble/>, className: "bg-request-modded text-white"},
    [RequestStatuses.Nominated]: {label: "Nominated", icon: <MdThumbUp/>, className: "bg-request-nominated text-white"},
    [RequestStatuses.Ranked]: {label: "Ranked", icon: <MdKeyboardDoubleArrowUp/>, className: "bg-request-ranked text-white"},
    [RequestStatuses.Rejected]: {label: "Rejected", icon: <MdClose/>, className: "bg-request-rejected text-white"},
    [RequestStatuses.Cancelled]: {label: "Cancelled", icon: <MdBlock/>, className: "bg-request-cancelled text-white"},
};

const unknownRequestStatusPresentation: StatusBadgePresentation = {
    label: "Unknown",
    icon: <MdQuestionMark/>,
    className: "bg-tertiary-600 text-white",
};

/** Falls back for values the backend sends before this build knows about them. */
export function getRequestStatusPresentation(status: RequestStatus): StatusBadgePresentation {
    return requestStatusPresentation[status] ?? unknownRequestStatusPresentation;
}
