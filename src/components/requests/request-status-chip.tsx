"use client";

import {StatusChip, type StatusChipProps} from "@/components/ui/status-chip";
import {cn} from "@/lib/utils";
import type {RequestStatus} from "@/types/request";
import {requestStatusPresentation} from "./request-status";

interface RequestStatusChipProps extends Omit<StatusChipProps, "label" | "icon"> {
    status: RequestStatus;
}

export default function RequestStatusChip({status, className, ...props}: RequestStatusChipProps) {
    const presentation = requestStatusPresentation[status];
    return <StatusChip {...presentation} {...props} className={cn(presentation.className, className)}/>;
}
