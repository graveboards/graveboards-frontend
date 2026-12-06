"use client";

import {FC, useState} from "react";
import {Select as SelectPrimitive} from "radix-ui";
import {FaCircleNotch} from "react-icons/fa6";
import {MdKeyboardArrowDown} from "react-icons/md";
import {Button} from "@/components/ui/button";
import {Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle} from "@/components/ui/dialog";
import {Select, SelectContent, SelectItem} from "@/components/ui/select";
import type {StatusBadgeOptions} from "@/components/ui/status-badge";
import {getRequestStatusPresentation} from "@/components/requests/request-status";
import RequestStatusBadge from "@/components/requests/request-status-badge";
import {useMetadataFormat} from "@/hooks/use-metadata-format";
import {RequestStatuses, type Request, type RequestStatus} from "@/types/request";

interface RequestStatusSelectProps extends Omit<StatusBadgeOptions, "className"> {
    request: Request;
    status: RequestStatus;
    /** Every status the viewer may see in the list, the current one included. */
    options: RequestStatus[];
    isPending: boolean;
    onChange: (status: RequestStatus) => void;
    /** Ask before cancelling, for requesters withdrawing their own request. */
    confirmCancel?: boolean;
}

/** The status badge, doubling as the control that changes it. A plain badge if there is nothing to choose. */
export const RequestStatusSelect: FC<RequestStatusSelectProps> = ({
    request, status, options, isPending, onChange, confirmCancel = false, ...badgeProps
}) => {
    const [isConfirming, setConfirming] = useState(false);
    const format = useMetadataFormat();
    const beatmapset = request.beatmapset_snapshot;
    const title = beatmapset ? format.title(beatmapset) : `Beatmapset ${request.beatmapset_id}`;

    if (options.length < 2) return <RequestStatusBadge status={status} {...badgeProps}/>;

    const choose = (value: string) => {
        const target = Number(value) as RequestStatus;
        if (confirmCancel && target === RequestStatuses.Cancelled) setConfirming(true);
        else onChange(target);
    };

    return (
        <>
            <Select value={String(status)} onValueChange={choose} disabled={isPending}>
                {/* Left alone, a letter typed on the closed trigger picks a match and saves it at once. */}
                <SelectPrimitive.Trigger asChild onKeyDown={(event) => {
                    const isShortcut = event.ctrlKey || event.metaKey || event.altKey;
                    if (!isShortcut && event.key.length === 1 && event.key !== " ") event.preventDefault();
                }}>
                    <button type="button" aria-busy={isPending}
                            aria-label={`Status: ${getRequestStatusPresentation(status).label}. Change status`}
                            className="pointer-events-auto relative flex shrink-0 cursor-pointer rounded-full after:absolute after:-inset-1.5 hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 disabled:cursor-not-allowed disabled:opacity-50">
                        <RequestStatusBadge status={status} {...badgeProps}>
                            {/* One fixed box for both, so the badge keeps its width while saving. */}
                            <span className="-mx-0.5 flex size-3.5 shrink-0 items-center justify-center" aria-hidden="true">
                                {isPending
                                    ? <FaCircleNotch className="size-2.5 animate-spin"/>
                                    : <MdKeyboardArrowDown className="size-3.5"/>}
                            </span>
                        </RequestStatusBadge>
                    </button>
                </SelectPrimitive.Trigger>
                <SelectContent>
                    {options.map((option) => (
                        <SelectItem key={option} value={String(option)}>
                            <RequestStatusBadge status={option}/>
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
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
                            onChange(RequestStatuses.Cancelled);
                        }}>
                            Cancel request
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
};
