"use client";

import {FC} from "react";
import {MdCheck, MdClose, MdMoreVert, MdSchedule} from "react-icons/md";
import {Button} from "@/components/ui/button";
import {DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger} from "@/components/ui/dropdown-menu";
import {Tooltip, TooltipContent, TooltipTrigger} from "@/components/ui/tooltip";
import {getRequestStatusPresentation} from "@/components/requests/request-status";
import {useAuth} from "@/context/auth-context";
import {canNominateRequest, getStaffStatusActions, getStatusActionLabel} from "@/lib/request-status-actions";
import {cn} from "@/lib/utils";
import {RequestStatuses, type Request, type RequestStatus} from "@/types/request";

const buttonActions = [
    {
        status: RequestStatuses.Pending,
        Icon: MdSchedule,
        className: "bg-request-pending hover:bg-request-pending active:bg-request-pending",
    },
    {
        status: RequestStatuses.Rejected,
        Icon: MdClose,
        className: "bg-request-rejected hover:bg-request-rejected active:bg-request-rejected",
    },
    {
        status: RequestStatuses.Accepted,
        Icon: MdCheck,
        className: "bg-request-accepted hover:bg-request-accepted active:bg-request-accepted",
    },
];

interface StaffRequestActionsProps {
    request: Request;
    status: RequestStatus;
    isPending: boolean;
    onChange: (status: RequestStatus) => void;
}

/** Status controls for the queue's staff: always two buttons and a menu, so that cards stay in line. */
export const StaffRequestActions: FC<StaffRequestActionsProps> = ({request, status, isPending, onChange}) => {
    const {user} = useAuth();
    const {buttons, menu} = getStaffStatusActions(status, {
        isRequester: user?.id === request.user_id,
        canNominate: canNominateRequest(request, user),
    });

    return (
        <div role="group" aria-label="Request status actions" aria-busy={isPending}
             className="pointer-events-auto flex shrink-0 items-center gap-1">
            <div className="flex flex-col gap-1 @min-[40rem]/list-card:flex-row">
                {buttonActions
                    .filter((action) => buttons.includes(action.status))
                    .map(({status: target, Icon, className}) => {
                        const label = getStatusActionLabel(status, target);

                        return (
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
                        );
                    })}
            </div>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button type="button" variant="tertiary-fill" size="xs" rounded="md" disabled={isPending}
                            aria-label="More status actions"
                            className="w-6 px-0 disabled:cursor-not-allowed disabled:opacity-50">
                        <MdMoreVert className="size-4 shrink-0" aria-hidden="true"/>
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                    {menu.map((target) => {
                        const {icon, className} = getRequestStatusPresentation(target);

                        return (
                            <DropdownMenuItem key={target} onSelect={() => onChange(target)}>
                                <span aria-hidden="true" className={cn("flex size-5 items-center justify-center rounded-full [&>svg]:size-3.5", className)}>
                                    {icon}
                                </span>
                                {getStatusActionLabel(status, target)}
                            </DropdownMenuItem>
                        );
                    })}
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    );
};
