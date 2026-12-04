"use client";

import {FC, useState} from "react";
import {MdBlock, MdReplay} from "react-icons/md";
import {Button} from "@/components/ui/button";
import {Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle} from "@/components/ui/dialog";
import {Tooltip, TooltipContent, TooltipTrigger} from "@/components/ui/tooltip";
import {getStatusActionLabel} from "@/lib/request-status-actions";
import {RequestStatuses, type Request, type RequestStatus} from "@/types/request";

interface RequesterRequestActionProps {
    request: Request;
    status: RequestStatus;
    /** The change on offer, from getRequesterStatusAction. */
    target: RequestStatus;
    isPending: boolean;
    onChange: (status: RequestStatus) => void;
}

/** The requester's own button: cancelling asks first, reopening does not. */
export const RequesterRequestAction: FC<RequesterRequestActionProps> = ({request, status, target, isPending, onChange}) => {
    const [isConfirming, setConfirming] = useState(false);
    const isCancel = target === RequestStatuses.Cancelled;
    const label = getStatusActionLabel(status, target);
    const Icon = isCancel ? MdBlock : MdReplay;
    const title = request.beatmapset_snapshot?.title ?? `Beatmapset ${request.beatmapset_id}`;

    return (
        <>
            <Tooltip>
                <TooltipTrigger asChild>
                    <Button type="button" variant="clear" size="xs" rounded="sm" disabled={isPending}
                            aria-label={label}
                            onClick={() => isCancel ? setConfirming(true) : onChange(target)}
                            className="pointer-events-auto -my-0.5 size-5 px-0 disabled:cursor-not-allowed disabled:opacity-50">
                        <Icon className="size-4 shrink-0" aria-hidden="true"/>
                    </Button>
                </TooltipTrigger>
                <TooltipContent>{label}</TooltipContent>
            </Tooltip>
            <Dialog open={isConfirming} onOpenChange={setConfirming}>
                <DialogContent className="border-tertiary-300 bg-tertiary-50 text-tertiary-950 dark:border-tertiary-700 dark:bg-tertiary-900 dark:text-white">
                    <DialogHeader>
                        <DialogTitle>Cancel request?</DialogTitle>
                        <DialogDescription className="text-tertiary-600 dark:text-tertiary-400">
                            Your request for {title} will be marked as cancelled. You can reopen it later.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button type="button" variant="tertiary-fill" onClick={() => setConfirming(false)}>
                            Keep request
                        </Button>
                        <Button type="button" onClick={() => {
                            setConfirming(false);
                            onChange(target);
                        }}>
                            Cancel request
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
};
