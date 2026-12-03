import {MdCheck, MdClose, MdSchedule} from "react-icons/md";
import type {StatusBadgePresentation} from "@/components/ui/status-badge";
import {RequestStatuses, type RequestStatus} from "@/types/request";

export const requestStatusPresentation: Record<RequestStatus, StatusBadgePresentation> = {
    [RequestStatuses.Pending]: {label: "Pending", icon: <MdSchedule/>, className: "bg-request-pending text-white"},
    [RequestStatuses.Accepted]: {label: "Accepted", icon: <MdCheck/>, className: "bg-request-accepted text-white"},
    [RequestStatuses.Rejected]: {label: "Rejected", icon: <MdClose/>, className: "bg-request-rejected text-white"},
};
