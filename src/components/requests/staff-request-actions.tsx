"use client";

import {FC} from "react";
import {MdCheck, MdClose, MdSchedule} from "react-icons/md";
import {Button} from "@/components/ui/button";
import {Tooltip, TooltipContent, TooltipTrigger} from "@/components/ui/tooltip";
import {getStaffButtonStatuses} from "@/lib/request-status-actions";
import {cn} from "@/lib/utils";
import {RequestStatuses, type RequestStatus} from "@/types/request";

const buttonActions = [
    {
        status: RequestStatuses.Pending,
        label: "Reset to pending",
        Icon: MdSchedule,
        className: "bg-request-pending hover:bg-request-pending active:bg-request-pending",
    },
    {
        status: RequestStatuses.Rejected,
        label: "Reject request",
        Icon: MdClose,
        className: "bg-request-rejected hover:bg-request-rejected active:bg-request-rejected",
    },
    {
        status: RequestStatuses.Accepted,
        label: "Accept request",
        Icon: MdCheck,
        className: "bg-request-accepted hover:bg-request-accepted active:bg-request-accepted",
    },
];

interface StaffRequestActionsProps {
    status: RequestStatus;
    isPending: boolean;
    onChange: (status: RequestStatus) => void;
}

/** The queue staff's quick buttons: always two, so that cards stay in line. */
export const StaffRequestActions: FC<StaffRequestActionsProps> = ({status, isPending, onChange}) => {
    const buttons = getStaffButtonStatuses(status);

    return (
        <div role="group" aria-label="Request status actions" aria-busy={isPending}
             className="pointer-events-auto flex shrink-0 flex-col gap-1 @min-[40rem]/list-card:flex-row">
            {buttonActions
                .filter((action) => buttons.includes(action.status))
                .map(({status: target, label, Icon, className}) => (
                    <Tooltip key={target}>
                        <TooltipTrigger asChild>
                            <Button type="button" size="xs" rounded="md" disabled={isPending}
                                    aria-label={label} onClick={() => onChange(target)}
                                    className={cn("hover:opacity-85 active:opacity-70 disabled:cursor-not-allowed disabled:opacity-50", className)}>
                                <Icon className="size-4 shrink-0" aria-hidden="true"/>
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>{label}</TooltipContent>
                    </Tooltip>
                ))}
        </div>
    );
};
