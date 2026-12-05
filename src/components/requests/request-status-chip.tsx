"use client";

import {StatusChip, type StatusChipProps} from "@/components/ui/status-chip";
import {cn} from "@/lib/utils";
import type {RequestStatus} from "@/types/request";
import {getRequestStatusPresentation} from "./request-status";

interface RequestStatusChipProps extends Omit<StatusChipProps, "label" | "icon"> {
    status: RequestStatus;
}

export default function RequestStatusChip({status, className, ...props}: RequestStatusChipProps) {
    const presentation = getRequestStatusPresentation(status);
    return <StatusChip {...presentation} {...props} className={cn(presentation.className, className)}/>;
}
