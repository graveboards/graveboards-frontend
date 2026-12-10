"use client";

import ArtistLabel from "@/components/new/beatmapsets/details/artist-label";
import {FC} from "react";
import {Request} from "@/types/request";
import {MdChevronRight, MdPlayArrow} from "react-icons/md";
import {formatTime} from "@/utils/time-utils";
import {Button} from "@/components/ui/button";
import {useBeatmapPreview} from "@/context/preview-context";
import {useMetadataFormat} from "@/hooks/use-metadata-format";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {createBeatmapPreviewSelection, getDefaultBeatmapPreview} from "@/lib/beatmap-preview-selection";
import {useRequestStatus} from "@/hooks/use-request-status";
import {StaffRequestActions} from "@/components/requests/staff-request-actions";
import {RequestComment} from "@/components/requests/request-comment";

import BeatmapStatusBadge from "@/components/new/beatmapsets/details/beatmap-status-badge";
import {InlineUserAvatar} from "@/components/new/users/inline-user-avatar";

import {ListRequestCardDetails} from "./list-request-card-details";
import {RequestStatusSelect} from "@/components/requests/request-status-select";
import {useAuth} from "@/context/auth-context";
import {getStaffStatusOptions} from "@/lib/request-status-actions";
import {RequestDate} from "@/components/requests/request-date";
import {getBeatmapsetPath, getUserProfilePath} from "@/utils/beatmap-utils";

interface ListRequestEditCardProps {
    request: Request,
}

const ListRequestEditCard: FC<ListRequestEditCardProps> = ({request}) => {
    const {status, isPending, changeStatus} = useRequestStatus(request);
    const {user} = useAuth();

    const pathname = usePathname();
    const currentQueueId = pathname.match(/^\/queues\/(\d+)(?:\/|$)/)?.[1];
    const isCurrentQueue = currentQueueId === String(request.queue_id);
    const {selectBeatmap} = useBeatmapPreview();
    const previewBeatmap = request.beatmapset_snapshot
        ? getDefaultBeatmapPreview(request.beatmapset_snapshot)
        : undefined;

    const format = useMetadataFormat();
    const beatmapset = request.beatmapset_snapshot;
    const title = beatmapset && format.title(beatmapset);
    const isRequesterHost = beatmapset?.user_id === request.user_id;
    const requesterLabel = isRequesterHost ? "by" : "Requested by";
    const handlePreview = () => {
        if (previewBeatmap && beatmapset) {
            selectBeatmap(createBeatmapPreviewSelection(previewBeatmap, beatmapset));
        }
    };

    const renderRequester = (className = "") => (
        <div className={`flex min-w-0 items-center gap-1 overflow-hidden whitespace-nowrap text-xs text-tertiary-600 dark:text-tertiary-400 ${className}`}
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
    );

    return (
        <article aria-label={beatmapset ? `${format.artist(beatmapset)} — ${title}` : `Beatmapset ${request.beatmapset_id}`} className="@container/list-card group/request-card relative isolate flex min-h-16 min-w-0 rounded-xl has-[>a:focus-visible]:outline-2 has-[>a:focus-visible]:outline-offset-2 has-[>a:focus-visible]:outline-primary-500">
            <Link href={getBeatmapsetPath(request.beatmapset_id)}
                  target="_blank" rel="noopener noreferrer"
                  aria-label={beatmapset ? `${format.artist(beatmapset)} — ${title}` : `Open beatmapset ${request.beatmapset_id}`}
                  className="absolute inset-0 z-0 rounded-xl focus-visible:outline-none"/>
            <div className="pointer-events-none relative z-10 hidden w-56 shrink-0 flex-col items-end justify-end gap-1.5 rounded-l-xl bg-tertiary-800 bg-center bg-no-repeat bg-size-[215%] p-2 pr-4 dark:bg-tertiary-950 @min-[64rem]/list-card:flex"
                 style={{backgroundImage: beatmapset ? `url(${beatmapset.covers["cover"]})` : undefined}}>
                <div className="flex gap-1.5">
                    <Button className="pointer-events-auto h-5 gap-1 px-1.5 text-xs font-semibold"
                            onClick={handlePreview} disabled={!previewBeatmap}
                            aria-label={`Preview ${title ?? "beatmapset"}`}>
                        <MdPlayArrow className="size-3.5 shrink-0" aria-hidden="true"/>
                        PREVIEW
                    </Button>
                    <div className="flex h-5 items-center overflow-hidden rounded-md bg-black/80 px-1.5 text-xs leading-none text-white">
                        {formatTime(previewBeatmap?.total_length ?? 0)}
                    </div>
                </div>
            </div>
            <div className="pointer-events-none relative z-10 flex min-w-0 flex-1 items-center gap-2 rounded-xl bg-tertiary-50 pr-4 pl-3 pt-1.5 pb-2.5 tracking-wide transition-colors duration-300 ease-in-out group-hover/request-card:bg-tertiary-200 dark:bg-tertiary-900 dark:text-white dark:group-hover/request-card:bg-tertiary-800 @min-[40rem]/list-card:gap-4 @min-[40rem]/list-card:px-4 @min-[40rem]/list-card:py-2 @min-[64rem]/list-card:-ml-2">
                <div className="flex min-w-0 flex-1 flex-col gap-1.5 @min-[40rem]/list-card:gap-0.5">
                    <div className="flex min-w-0 items-center justify-between gap-2">
                        <div className="flex min-w-0 flex-1 items-baseline gap-1.5">
                            <span className="min-w-0 truncate font-bold leading-5 @min-[40rem]/list-card:leading-6" title={title}>
                                {title ?? `Beatmapset ${request.beatmapset_id}`}
                            </span>
                            {beatmapset?.artist && <>
                                <span className="shrink-0 @max-[40rem]/list-card:hidden">·</span>
                                <ArtistLabel artist={format.artist(beatmapset)} trackId={beatmapset.track_id}
                                    className="max-w-[40%] text-xs font-semibold @max-[40rem]/list-card:hidden"/>
                            </>}
                        </div>
                        <Button className="pointer-events-auto h-4 shrink-0 gap-1 px-2.5 text-xs font-semibold @max-[40rem]/list-card:relative @max-[40rem]/list-card:overflow-visible @max-[40rem]/list-card:after:absolute @max-[40rem]/list-card:after:-inset-x-3 @max-[40rem]/list-card:after:-inset-y-2 @min-[40rem]/list-card:h-5 @min-[40rem]/list-card:px-1.5 @min-[64rem]/list-card:hidden"
                                onClick={handlePreview} disabled={!previewBeatmap}
                                aria-label={`Preview ${title ?? "beatmapset"}`}>
                            <MdPlayArrow className="size-3 shrink-0 @min-[40rem]/list-card:size-3.5" aria-hidden="true"/>
                            <span className="hidden @min-[40rem]/list-card:inline">PREVIEW</span>
                        </Button>
                        <div className="hidden min-w-0 max-w-[40%] shrink-0 @min-[64rem]/list-card:block">
                            <ListRequestCardDetails beatmapset={beatmapset} beatmapsetId={request.beatmapset_id}/>
                        </div>
                    </div>
                    {/* On a narrow card the artist and the requester get a row of their own, so the card has three rows. */}
                    <div className="flex min-w-0 items-center gap-1.5 @min-[40rem]/list-card:hidden">
                        {beatmapset?.artist && <>
                            <ArtistLabel artist={format.artist(beatmapset)} trackId={beatmapset.track_id}
                                className="max-w-[45%] text-xs font-semibold"/>
                            <span className="shrink-0 text-xs text-tertiary-600 dark:text-tertiary-400">·</span>
                        </>}
                        {renderRequester()}
                    </div>
                    <div className="flex min-w-0 items-center justify-between gap-2">
                        <div className="flex min-w-0 flex-1 items-center gap-1.5">
                            <RequestStatusSelect request={request} status={status} isPending={isPending} onChange={changeStatus}
                                                 options={getStaffStatusOptions(request, status, user)} size="xs" collapseAt="sm" collapseRelativeTo="container"/>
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
                            {beatmapset && !isRequesterHost && <span className="shrink-0 text-xs text-tertiary-600 dark:text-tertiary-400 @max-[40rem]/list-card:hidden">·</span>}
                            {renderRequester("@max-[40rem]/list-card:hidden")}
                        </div>
                        <div className="min-w-0 max-w-[45%] shrink-0 @min-[64rem]/list-card:hidden">
                            <ListRequestCardDetails beatmapset={beatmapset} beatmapsetId={request.beatmapset_id}/>
                        </div>
                        <div className="ml-auto hidden shrink-0 @min-[64rem]/list-card:block">
                            <RequestDate createdAt={request.created_at}/>
                        </div>
                    </div>
                </div>

                <div className={`flex shrink-0 items-center justify-end gap-2 @min-[40rem]/list-card:gap-3${request.comment ? "" : " @max-[40rem]/list-card:hidden"}`}>
                    <div className="flex size-9 shrink-0 items-center justify-center">
                        {request.comment && (
                            <RequestComment comment={request.comment}/>
                        )}
                    </div>

                    {/* Narrow cards leave the quick buttons out; the status badge changes the status there. */}
                    <div className="hidden @min-[40rem]/list-card:block">
                        <StaffRequestActions status={status} isPending={isPending} onChange={changeStatus}/>
                    </div>
                </div>
            </div>

            <Link href={getBeatmapsetPath(request.beatmapset_id)}
                  target="_blank" rel="noopener noreferrer"
                  aria-label={`Open ${title ?? `beatmapset ${request.beatmapset_id}`}`}
                  className="relative z-0 -ml-8 flex w-14 shrink-0 items-center justify-center rounded-r-xl bg-tertiary-100 pl-8 transition-all duration-150 ease-in-out group-hover/request-card:w-20 group-hover/request-card:bg-tertiary-200 active:bg-tertiary-300 focus-visible:outline-none dark:bg-tertiary-800 dark:group-hover/request-card:bg-tertiary-700 dark:active:bg-tertiary-600">
                <MdChevronRight className="size-6 shrink-0 text-tertiary-600 dark:text-tertiary-400" aria-hidden="true"/>
            </Link>
        </article>
    );
};

export default ListRequestEditCard;
