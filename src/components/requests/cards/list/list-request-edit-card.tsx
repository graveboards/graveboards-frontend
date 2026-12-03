"use client";

import ArtistLabel from "@/components/new/beatmapsets/details/artist-label";
import {FC, useActionState} from "react";
import {Request, RequestStatus, RequestStatuses} from "@/types/request";
import {MdCheck, MdChevronRight, MdClose, MdPlayArrow, MdSchedule} from "react-icons/md";
import {formatTime} from "@/utils/time-utils";
import {Button} from "@/components/ui/button";
import {useBeatmapPreview} from "@/context/preview-context";
import {patchRequest} from "@/actions/requests";
import Link from "next/link";
import {usePathname} from "next/navigation";
import toast from "react-hot-toast";
import {useRevalidateRequests} from "@/hooks/use-revalidate-requests";
import {cn} from "@/lib/utils";
import {createBeatmapPreviewSelection, getDefaultBeatmapPreview} from "@/lib/beatmap-preview-selection";
import {Tooltip, TooltipContent, TooltipTrigger} from "@/components/ui/tooltip";
import {RequestComment} from "@/components/requests/request-comment";

import BeatmapStatusBadge from "@/components/new/beatmapsets/details/beatmap-status-badge";
import {InlineUserAvatar} from "@/components/new/users/inline-user-avatar";

import {ListRequestCardDetails} from "./list-request-card-details";
import RequestStatusBadge from "@/components/requests/request-status-badge";
import {RequestDate} from "@/components/requests/request-date";
import {getBeatmapsetPath, getUserProfilePath} from "@/utils/beatmap-utils";

interface ListRequestEditCardProps {
    request: Request,
}

const requestStatusActions = [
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

const ListRequestEditCard: FC<ListRequestEditCardProps> = ({request}) => {
    const revalidateRequests = useRevalidateRequests();

    const pathname = usePathname();
    const currentQueueId = pathname.match(/^\/queues\/(\d+)(?:\/|$)/)?.[1];
    const isCurrentQueue = currentQueueId === String(request.queue_id);
    const {selectBeatmap} = useBeatmapPreview();
    const previewBeatmap = request.beatmapset_snapshot
        ? getDefaultBeatmapPreview(request.beatmapset_snapshot)
        : undefined;

    const [requestStatusState, dispatchRequestStatus, isRequestStatusPending] = useActionState(async (prevState: {
        baseStatus: RequestStatus;
        status: RequestStatus;
    }, formData: FormData) => {
        const currentStatus = prevState.baseStatus === request.status ? prevState.status : request.status;
        const action = requestStatusActions.find(({status}) => String(status) === formData.get("status"));

        if (!action || action.status === currentStatus) return {baseStatus: request.status, status: currentStatus};

        const {status} = action;
        try {
            const result = await patchRequest(request.id, {status});

            if (!result) {
                toast.error("Failed to update request status");
                return {baseStatus: request.status, status: currentStatus};
            }
        } catch {
            toast.error("Failed to update request status");
            return {baseStatus: request.status, status: currentStatus};
        }

        toast.success("Request status updated");
        await revalidateRequests();
        return {baseStatus: request.status, status};
    }, {baseStatus: request.status, status: request.status});

    const displayedStatus = requestStatusState.baseStatus === request.status
        ? requestStatusState.status
        : request.status;

    const beatmapset = request.beatmapset_snapshot;
    const isRequesterHost = beatmapset?.user_id === request.user_id;
    const requesterLabel = isRequesterHost ? "by" : "Requested by";
    const handlePreview = () => {
        if (previewBeatmap && beatmapset) {
            selectBeatmap(createBeatmapPreviewSelection(previewBeatmap, beatmapset));
        }
    };

    return (
        <div className="@container/list-card relative isolate flex min-h-16 min-w-0 rounded-xl has-[>a:focus-visible]:outline-2 has-[>a:focus-visible]:outline-offset-2 has-[>a:focus-visible]:outline-primary-500">
            <div className="relative z-10 hidden w-56 shrink-0 flex-col items-end justify-end gap-1.5 rounded-l-xl bg-tertiary-800 bg-center bg-no-repeat bg-size-[215%] p-2 pr-4 dark:bg-tertiary-950 @min-[64rem]/list-card:flex"
                 style={{backgroundImage: beatmapset ? `url(${beatmapset.covers["cover"]})` : undefined}}>
                <div className="flex gap-1.5">
                    <Button className="pointer-events-auto h-6.5 gap-1 px-1.5 text-sm font-semibold"
                            onClick={handlePreview} disabled={!previewBeatmap}
                            aria-label={`Preview ${beatmapset?.title ?? "beatmapset"}`}>
                        <MdPlayArrow className="size-4 shrink-0" aria-hidden="true"/>
                    </Button>
                    <div className="max-h-7 overflow-hidden rounded-lg bg-black/80 p-1.5 text-sm leading-none text-white">
                        {formatTime(previewBeatmap?.total_length ?? 0)}
                    </div>
                </div>
            </div>
            <div className="relative z-10 flex min-w-0 flex-1 items-center gap-2 rounded-xl bg-tertiary-50 px-3 py-2 tracking-wide transition-colors duration-300 ease-in-out dark:bg-tertiary-900 dark:text-white @min-[40rem]/list-card:gap-4 @min-[40rem]/list-card:px-4 @min-[64rem]/list-card:-ml-2">
                <div className="flex min-w-0 flex-1 flex-col gap-1.5 @min-[40rem]/list-card:gap-0.5">
                    <div className="flex min-w-0 items-center justify-between gap-2">
                        <div className="flex min-w-0 flex-1 items-baseline gap-1.5">
                            <span className="min-w-0 truncate font-bold leading-6" title={beatmapset?.title}>
                                {beatmapset?.title ?? `Beatmapset ${request.beatmapset_id}`}
                            </span>
                            {beatmapset?.artist && <>
                                <span className="shrink-0">·</span>
                                <ArtistLabel artist={beatmapset.artist} trackId={beatmapset.track_id}
                                    className="max-w-[40%] text-xs font-semibold"/>
                            </>}
                        </div>
                        <Button className="pointer-events-auto h-6 shrink-0 gap-1 px-1.5 text-xs font-semibold @min-[64rem]/list-card:hidden"
                                onClick={handlePreview} disabled={!previewBeatmap}
                                aria-label={`Preview ${beatmapset?.title ?? "beatmapset"}`}>
                            <MdPlayArrow className="size-3.5 shrink-0" aria-hidden="true"/>
                        </Button>
                        <div className="hidden min-w-0 max-w-[40%] shrink-0 @min-[64rem]/list-card:block">
                            <ListRequestCardDetails beatmapset={beatmapset} beatmapsetId={request.beatmapset_id}/>
                        </div>
                    </div>
                    <div className="flex min-w-0 items-center justify-between gap-2">
                        <div className="flex min-w-0 flex-1 items-center gap-1.5">
                            <RequestStatusBadge status={displayedStatus} size="xs" collapseAt="sm" collapseRelativeTo="container"/>
                            {beatmapset && <>
                                <BeatmapStatusBadge status={beatmapset.status} size="xs" display="icon"/>
                                {!isRequesterHost && (
                                    <div className="flex min-w-0 items-center gap-1 overflow-hidden whitespace-nowrap text-xs text-tertiary-600 dark:text-tertiary-400" title={`by ${beatmapset.creator}`}>
                                        by <Link href={getUserProfilePath(beatmapset.user_id)}
                                                 target="_blank" rel="noopener noreferrer"
                                                 className="pointer-events-auto flex min-w-0 items-center gap-1 font-semibold text-primary-650 hover:underline dark:text-primary-300">
                                            <InlineUserAvatar avatarUrl={beatmapset.user_profile?.avatar_url}/>
                                            <span className="truncate">{beatmapset.creator}</span>
                                        </Link>
                                    </div>
                                )}
                            </>}
                            {beatmapset && !isRequesterHost && <span className="shrink-0 text-xs text-tertiary-600 dark:text-tertiary-400">·</span>}
                            <div className="flex min-w-0 items-center gap-1 overflow-hidden whitespace-nowrap text-xs text-tertiary-600 dark:text-tertiary-400"
                                 title={`${requesterLabel} ${request.user_profile?.username ?? "unknown user"}`}>
                                {requesterLabel} <Link href={getUserProfilePath(request.user_id)}
                                                      target="_blank" rel="noopener noreferrer"
                                                      aria-label={`${requesterLabel} ${request.user_profile?.username ?? "unknown user"}`}
                                                      className="pointer-events-auto flex min-w-0 items-center gap-1 font-semibold text-primary-650 hover:underline dark:text-primary-300">
                                    <InlineUserAvatar avatarUrl={request.user_profile?.avatar_url}/>
                                    <span className="truncate">{request.user_profile?.username ?? "Unknown user"}</span>
                                </Link>
                                {request.queue && !isCurrentQueue && <>
                                    {" on "}<Link href={`/queues/${request.queue_id}`}
                                                 className="pointer-events-auto min-w-0 truncate font-semibold text-primary-650 hover:underline dark:text-primary-300"
                                                 target="_blank" rel="noopener noreferrer">{request.queue.name}</Link>
                                </>}
                            </div>
                        </div>
                        <div className="min-w-0 max-w-[45%] shrink-0 @min-[64rem]/list-card:hidden">
                            <ListRequestCardDetails beatmapset={beatmapset} beatmapsetId={request.beatmapset_id}/>
                        </div>
                        <div className="ml-auto hidden shrink-0 @min-[64rem]/list-card:block">
                            <RequestDate createdAt={request.created_at}/>
                        </div>
                    </div>
                </div>

                <div className="flex shrink-0 items-center justify-end gap-2 @min-[40rem]/list-card:gap-3">
                    <div className="flex size-9 shrink-0 items-center justify-center">
                        {request.comment && (
                            <RequestComment comment={request.comment}/>
                        )}
                    </div>

                    <form action={dispatchRequestStatus}
                          aria-label="Request status actions"
                          aria-busy={isRequestStatusPending}
                          className="pointer-events-auto flex shrink-0 flex-col gap-1 @min-[40rem]/list-card:flex-row">
                        {requestStatusActions
                            .filter(({status}) => status !== displayedStatus)
                            .map(({status, label, Icon, className}) => (
                                <Tooltip key={status}>
                                    <TooltipTrigger asChild>
                                        <Button type="submit" name="status" value={status} size="xs" rounded="md"
                                                disabled={isRequestStatusPending}
                                                aria-label={label}
                                                className={cn("hover:opacity-85 active:opacity-70 disabled:cursor-not-allowed disabled:opacity-50", className)}>
                                            <Icon className="size-4 shrink-0" aria-hidden="true"/>
                                        </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>{label}</TooltipContent>
                                </Tooltip>
                            ))}
                    </form>
                </div>
            </div>

            <Link href={getBeatmapsetPath(request.beatmapset_id)}
                  target="_blank" rel="noopener noreferrer"
                  aria-label={`Open ${beatmapset?.title ?? `beatmapset ${request.beatmapset_id}`}`}
                  className="relative z-0 -ml-8 flex w-14 shrink-0 items-center justify-center rounded-r-xl bg-tertiary-100 pl-8 transition-all duration-150 ease-in-out hover:w-20 hover:bg-tertiary-200 active:bg-tertiary-300 focus-visible:outline-none dark:bg-tertiary-800 dark:hover:bg-tertiary-700 dark:active:bg-tertiary-600">
                <MdChevronRight className="size-6 shrink-0 text-tertiary-600 dark:text-tertiary-400" aria-hidden="true"/>
            </Link>
        </div>
    );
};

export default ListRequestEditCard;
