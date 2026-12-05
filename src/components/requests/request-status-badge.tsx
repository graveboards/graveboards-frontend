import type {ReactNode} from "react";
import {StatusBadge, type StatusBadgeOptions} from "@/components/ui/status-badge";
import {cn} from "@/lib/utils";
import type {RequestStatus} from "@/types/request";
import {getRequestStatusPresentation} from "./request-status";

interface RequestStatusBadgeProps extends StatusBadgeOptions {
    status: RequestStatus;
    children?: ReactNode;
}

export default function RequestStatusBadge({status, className, ...props}: RequestStatusBadgeProps) {
    const presentation = getRequestStatusPresentation(status);
    return <StatusBadge {...presentation} {...props} className={cn(presentation.className, className)}/>;
}
