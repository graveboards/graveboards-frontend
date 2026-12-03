"use client";

import {FC} from "react";
import {MdMoreVert} from "react-icons/md";
import {Button} from "@/components/ui/button";
import {DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger} from "@/components/ui/dropdown-menu";
import {Tooltip, TooltipContent, TooltipTrigger} from "@/components/ui/tooltip";
import {getRequestStatusPresentation} from "@/components/requests/request-status";
import {useAuth} from "@/context/auth-context";
import {canNominateRequest, getStaffStatusActions, getStatusActionLabel} from "@/lib/request-status-actions";
import {cn} from "@/lib/utils";
import type {Request, RequestStatus} from "@/types/request";

interface StaffRequestActionsProps {
    request: Request;
    status: RequestStatus;
    isPending: boolean;
    onChange: (status: RequestStatus) => void;
}

/** Status buttons for the queue's staff: the usual next steps, with everything else in a menu. */
export const StaffRequestActions: FC<StaffRequestActionsProps> = ({request, status, isPending, onChange}) => {
    const {user} = useAuth();
    const {quick, menu} = getStaffStatusActions(status, {
        isRequester: user?.id === request.user_id,
        canNominate: canNominateRequest(request, user),
    });

    return (
        <div role="group" aria-label="Request status actions" aria-busy={isPending}
             className="pointer-events-auto flex shrink-0 flex-col gap-1 @min-[40rem]/list-card:flex-row">
            {quick.map((target) => {
                const {icon, className} = getRequestStatusPresentation(target);
                const label = getStatusActionLabel(status, target);

                return (
                    <Tooltip key={target}>
                        <TooltipTrigger asChild>
                            {/* No variant: its hover colours would replace the status colour. */}
                            <Button type="button" variant={null} size="xs" rounded="md" disabled={isPending}
                                    aria-label={label} onClick={() => onChange(target)}
                                    className={cn(className, "hover:opacity-85 active:opacity-70 disabled:cursor-not-allowed disabled:opacity-50 [&>svg]:size-4")}>
                                {icon}
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>{label}</TooltipContent>
                    </Tooltip>
                );
            })}
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button type="button" variant="tertiary-fill" size="xs" rounded="md" disabled={isPending}
                            aria-label="More status actions"
                            className="disabled:cursor-not-allowed disabled:opacity-50">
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
