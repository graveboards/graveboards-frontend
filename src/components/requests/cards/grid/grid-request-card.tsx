"use client";

import ArtistLabel from "@/components/new/beatmapsets/details/artist-label";
import {FC, useState} from "react";
import {MdFavorite, MdPerson, MdPlayArrow} from "react-icons/md";
import {formatTime} from "@/utils/time-utils";
import {Button} from "@/components/ui/button";
import {useBeatmapPreview} from "@/context/preview-context";
import {useMetadataFormat} from "@/hooks/use-metadata-format";
import {cn} from "@/lib/utils";
import {createBeatmapPreviewSelection, getDefaultBeatmapPreview} from "@/lib/beatmap-preview-selection";
import Link from "next/link";
import {usePathname} from "next/navigation";
import BeatmapStatusBadge from "@/components/new/beatmapsets/details/beatmap-status-badge";
import {InlineUserAvatar} from "@/components/new/users/inline-user-avatar";
import {RequestComment} from "@/components/requests/request-comment";
import {Request} from "@/types/request";
import {GridBeatmapsetCardDetails} from "@/components/new/beatmapsets/cards/grid/grid-beatmapset-card-details";
import {RequestStatusSelect} from "@/components/requests/request-status-select";
import {RequestDate} from "@/components/requests/request-date";
import {getBeatmapsetPath, getUserProfilePath} from "@/utils/beatmap-utils";
import {useAuth} from "@/context/auth-context";
import {useRequestStatus} from "@/hooks/use-request-status";
import {getRequesterStatusOptions, getStaffStatusOptions} from "@/lib/request-status-actions";

interface RequestPanelProps {
    request: Request;
    showQueue?: boolean;
    /** On the queue's manage page, where the status list offers what staff may set. */
    editMode?: boolean;
    /** A shorter card with smaller cover art, for boards where many cards share the screen. */
    compact?: boolean;
}

const numberFormat = new Intl.NumberFormat("en", {
    notation: "compact",
});

const GridRequestCard: FC<RequestPanelProps> = ({request, showQueue = true, editMode = false, compact = false}) => {
    const [isHovered, setHover] = useState(false);
    const pathname = usePathname();
    const {selectBeatmap} = useBeatmapPreview();
    const format = useMetadataFormat();
    const {user} = useAuth();
    const {status, isPending, changeStatus} = useRequestStatus(request);
    const statusOptions = editMode
        ? getStaffStatusOptions(request, status, user)
        : getRequesterStatusOptions(request, status, user?.id);
    const beatmapset = request.beatmapset_snapshot;
    const currentQueueId = pathname.match(/^\/queues\/(\d+)(?:\/|$)/)?.[1];
    const isCurrentQueue = currentQueueId === String(request.queue_id);
    const showQueueFooter = showQueue && Boolean(request.queue) && !isCurrentQueue;
    const isRequesterHost = beatmapset?.user_id === request.user_id;
    const requesterLabel = isRequesterHost ? "by" : "Requested by";
    const requesterName = request.user_profile?.username ?? "Unknown user";
    const showHost = Boolean(beatmapset && !isRequesterHost);
    const avatarUser = beatmapset && !isRequesterHost
        ? {id: beatmapset.user_id, name: beatmapset.creator, url: beatmapset.user_profile?.avatar_url}
        : {id: request.user_id, name: requesterName, url: request.user_profile?.avatar_url};
    const title = beatmapset ? format.title(beatmapset) : `Beatmapset ${request.beatmapset_id}`;
    const hover = isHovered && (beatmapset?.beatmap_snapshots.length ?? 0) > 1;
    const previewBeatmap = beatmapset ? getDefaultBeatmapPreview(beatmapset) : undefined;
    const handlePreview = () => {
        if (previewBeatmap && beatmapset) {
            selectBeatmap(createBeatmapPreviewSelection(previewBeatmap, beatmapset));
        }
    };

    return (
        <article aria-label={beatmapset ? `${format.artist(beatmapset)} — ${title}` : title} className={cn("group/request-card relative isolate flex min-w-0 flex-col items-start shrink-0 rounded-xl overflow-hidden self-stretch has-[>a:focus-visible]:outline-2 has-[>a:focus-visible]:outline-offset-2 has-[>a:focus-visible]:outline-primary-500", compact ? "h-52" : "h-64", showQueueFooter && "h-70")}>
            <Link
                href={getBeatmapsetPath(request.beatmapset_id)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={beatmapset ? `${format.artist(beatmapset)} — ${title}` : `Open ${title}`}
                className="absolute inset-0 z-0 rounded-xl focus-visible:outline-none"
            />
            <div
                className={cn("pointer-events-none z-20 relative overflow-hidden rounded-b-xl p-2.5 gap-3 flex grow shrink-0 basis-0 self-stretch justify-between transition-[filter] duration-300 ease-in-out bg-tertiary-800 dark:bg-tertiary-950 bg-center bg-no-repeat tracking-[0.25px] before:pointer-events-none before:absolute before:inset-0 before:z-0 before:bg-[linear-gradient(to_bottom,rgba(0,0,0,0.2),transparent_30%,transparent_60%,rgba(0,0,0,0.2))] before:opacity-0 before:transition-opacity before:duration-300 before:ease-in-out group-hover/request-card:before:opacity-100", {"delay-300": hover})}
                style={{
                    backgroundImage: beatmapset
                        ? `linear-gradient(to bottom, rgba(0,0,0,0.6), transparent 25%, transparent 50%, rgba(0,0,0,0.8)), url(${beatmapset.covers["cover"]})`
                        : undefined,
                    backgroundSize: "100% 100%, 215%",
                }}>
                <div
                    className={cn("relative w-full h-full transition-opacity duration-300 ease-in-out delay-300 z-10", hover && "opacity-0 delay-0")}>
                    <div className="flex w-full justify-between gap-1.5">
                        <div className="flex gap-1.5 items-center">
                            <RequestStatusSelect request={request} status={status} isPending={isPending} onChange={changeStatus}
                                                 options={statusOptions} confirmCancel={!editMode}
                                                 size="md"/>
                            {beatmapset && <BeatmapStatusBadge
                                status={beatmapset.status}
                                size="md"
                                display="icon"
                            />}
                        </div>

                        <div className="flex gap-1.5 items-center">
                            <Button
                                onClick={handlePreview}
                                disabled={!previewBeatmap}
                                aria-label={`Preview ${title}`}
                                className="pointer-events-auto px-1.5 gap-1 h-6.5 font-semibold text-sm box-border max-md:relative max-md:overflow-visible max-md:px-2.5 max-md:after:absolute max-md:after:-inset-x-2 max-md:after:-inset-y-1.5"
                            >
                                <MdPlayArrow className="size-4 shrink-0" aria-hidden="true"/>
                                {/* Phones get the icon alone, a wider target; the label stays for screen readers. */}
                                <span className="max-md:sr-only">PREVIEW</span>
                            </Button>
                            <div
                                className="bg-black/80 text-white rounded-lg p-1.5 leading-none text-sm overflow-hidden box-border">
                                {formatTime(previewBeatmap?.total_length ?? 0)}
                            </div>
                        </div>
                    </div>

                    <div className="absolute bottom-0 w-full text-white">
                        <div className={cn("text-lg font-bold leading-6 text-shadow-md text-shadow-black/40", compact && "line-clamp-2")}>
                            {title}
                        </div>
                        <ArtistLabel artist={beatmapset && format.artist(beatmapset)} trackId={beatmapset?.track_id}
                            className="text-sm font-semibold text-shadow-md text-shadow-black/40"/>
                    </div>
                </div>

                <div
                    className={cn("absolute w-full h-full backdrop-blur-sm backdrop-brightness-75 -mt-2.5 -ml-2.5 duration-300 delay-300 z-0", !hover && "opacity-0 delay-0")}/>
            </div>
            <div
                className={cn("pointer-events-none bg-tertiary-100 group-hover/request-card:bg-tertiary-200 dark:group-hover/request-card:bg-tertiary-800 dark:text-white dark:bg-tertiary-900 flex shrink-0 gap-3 p-2.5 pt-4.5 -mt-2 self-stretch min-w-0 transition-colors duration-300 ease-in-out overflow-hidden relative tracking-wide z-10", showQueueFooter && "rounded-b-xl")}>
                <Link href={getUserProfilePath(avatarUser.id)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`View ${avatarUser.name}'s profile`}
                      className="pointer-events-auto z-10 flex size-10 shrink-0 items-center justify-center rounded-full bg-tertiary-200 bg-cover bg-center text-tertiary-600 dark:bg-tertiary-800 dark:text-tertiary-400"
                      style={avatarUser.url ? {backgroundImage: `url(${avatarUser.url})`} : undefined}>
                    {!avatarUser.url && <MdPerson className="size-6" aria-hidden="true"/>}
                </Link>
                <div className="z-10 min-w-0 flex-1">
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 text-xs text-tertiary-600 dark:text-tertiary-400">
                            <div className="flex min-w-0 items-center gap-1.5">
                                {showHost && beatmapset && <>
                                    <div className="flex min-w-0 items-center gap-1 whitespace-nowrap" title={`by ${beatmapset.creator}`}>
                                        by <Link href={getUserProfilePath(beatmapset.user_id)}
                                                 target="_blank"
                                                 rel="noopener noreferrer"
                                                 className="pointer-events-auto min-w-0 truncate font-semibold text-primary-650 hover:underline dark:text-primary-300">
                                            {beatmapset.creator}
                                        </Link>
                                    </div>
                                    <span className="shrink-0">·</span>
                                </>}
                                <div className="flex min-w-0 items-center gap-1 whitespace-nowrap" title={`${requesterLabel} ${requesterName}`}>
                                    {requesterLabel} <Link href={getUserProfilePath(request.user_id)}
                                                          target="_blank"
                                                          rel="noopener noreferrer"
                                                          aria-label={`${requesterLabel} ${requesterName}`}
                                                          className="pointer-events-auto flex min-w-0 items-center gap-1 font-semibold text-primary-650 hover:underline dark:text-primary-300">
                                        {showHost && <InlineUserAvatar avatarUrl={request.user_profile?.avatar_url}/>}
                                        <span className="truncate">{requesterName}</span>
                                    </Link>
                                </div>
                            </div>
                            <div className="flex items-center justify-end gap-1.5">
                                {beatmapset && <>
                                    <div className="flex items-center gap-1">
                                        <MdPlayArrow aria-hidden="true"/>
                                        {numberFormat.format(beatmapset.play_count)}
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <MdFavorite aria-hidden="true"/>
                                        {numberFormat.format(beatmapset.favourite_count)}
                                    </div>
                                </>}
                            </div>
                            <span className="min-w-0 truncate" title={beatmapset?.source}>
                                {beatmapset?.source}
                            </span>
                            <div className="justify-self-end">
                                <RequestDate createdAt={request.created_at}/>
                            </div>
                        </div>
                        {request.comment && (
                            <div className="flex size-9 shrink-0 items-center justify-center">
                                <RequestComment comment={request.comment}/>
                            </div>
                        )}
                    </div>
                    {beatmapset && (
                        <GridBeatmapsetCardDetails
                            beatmapset={beatmapset}
                            onMouseEnter={() => setHover(true)}
                            onMouseLeave={() => setHover(false)}
                        />
                    )}
                </div>
            </div>
            {showQueueFooter && (
                <Link
                    href={`/queues/${request.queue_id}`}
                    className="relative z-0 bg-tertiary-200 dark:bg-tertiary-800 w-full flex shrink-0 items-center justify-center text-tertiary-700 dark:text-tertiary-300 h-10 -mt-4 pt-4 text-sm"
                >
                    <span className="truncate">{request.queue?.name}</span>
                </Link>
            )}
        </article>
    );
};

export default GridRequestCard;
