"use client";

import ArtistLabel from "@/components/new/beatmapsets/details/artist-label";
import React, {FC} from "react";
import {BeatmapsetSnapshot} from "@/types/beatmapset";
import {MdCheckCircle, MdChevronRight, MdFavorite, MdPlayArrow} from "react-icons/md";
import {formatTime} from "@/utils/time-utils";
import {Button} from "@/components/ui/button";
import {useBeatmapPreview} from "@/context/preview-context";
import {createBeatmapPreviewSelection, getDefaultBeatmapPreview} from "@/lib/beatmap-preview-selection";
import Link from "next/link";
import BeatmapStatusBadge from "@/components/new/beatmapsets/details/beatmap-status-badge";
import {InlineUserAvatar} from "@/components/new/users/inline-user-avatar";

import {ListBeatmapsetCardDetails} from "./list-beatmapset-card-details";
import {getBeatmapsetStatusDate} from "@/utils/beatmapset-utils";
import {getBeatmapsetPath, getUserProfilePath} from "@/utils/beatmap-utils";

interface BeatmapsetProps {
    beatmapset: BeatmapsetSnapshot,
    editMode?: boolean;
}

const numberFormat = new Intl.NumberFormat("en", {
    notation: "compact",
});

const dateFormat = new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
});

const ListBeatmapsetCard: FC<BeatmapsetProps> = ({beatmapset}) => {
    const {selectBeatmap} = useBeatmapPreview();
    const previewBeatmap = getDefaultBeatmapPreview(beatmapset);
    const statusDate = getBeatmapsetStatusDate(beatmapset);
    const date = statusDate.value ? new Date(statusDate.value) : null;
    const formattedDate = date && Number.isFinite(date.getTime()) ? dateFormat.format(date) : null;
    const handlePreview = () => {
        if (previewBeatmap) {
            selectBeatmap(createBeatmapPreviewSelection(previewBeatmap, beatmapset));
        }
    };

    return (
        <div className="@container/list-card group/beatmapset-card relative isolate flex min-h-16 min-w-0 rounded-xl overflow-hidden has-[>a:focus-visible]:outline-2 has-[>a:focus-visible]:outline-offset-2 has-[>a:focus-visible]:outline-primary-500">
            <Link
                href={getBeatmapsetPath(beatmapset.beatmapset_id)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${beatmapset.artist} — ${beatmapset.title}`}
                className="absolute inset-0 z-0 rounded-xl focus-visible:outline-none"
            />
            <div
                className="pointer-events-none relative z-10 hidden w-56 shrink-0 flex-col items-end justify-end gap-1.5 rounded-l-xl bg-tertiary-800 bg-center bg-no-repeat bg-size-[215%] p-2 pr-4 dark:bg-tertiary-950 @min-[64rem]/list-card:flex"
                style={{backgroundImage: `url(${beatmapset.covers["cover"]})`}}>
                <div className="relative z-10 flex gap-1.5">
                    <Button className="pointer-events-auto px-1.5 gap-1 h-6.5 font-semibold text-sm"
                            onClick={handlePreview}
                            aria-label={`Preview ${beatmapset.title}`}
                            disabled={!previewBeatmap}>
                        <MdPlayArrow className="size-4 shrink-0" aria-hidden="true"/>
                    </Button>
                    <div
                        className="bg-black/80 text-white rounded-lg p-1.5 leading-none text-sm overflow-hidden max-h-7 box-border">
                        {formatTime(previewBeatmap?.total_length ?? 0)}
                    </div>
                </div>
            </div>
            <div className="pointer-events-none relative z-10 min-w-0 flex-1 rounded-xl bg-tertiary-50 px-3 py-2 tracking-wide transition-colors duration-300 ease-in-out group-hover/beatmapset-card:bg-tertiary-200 dark:bg-tertiary-900 dark:group-hover/beatmapset-card:bg-tertiary-800 dark:text-white @min-[40rem]/list-card:px-4 @min-[64rem]/list-card:-ml-2">
                <div className="flex h-full min-w-0 flex-col justify-center gap-1.5 @min-[40rem]/list-card:gap-0.5">
                    <div className="flex min-w-0 items-center justify-between gap-2">
                        <div className="flex min-w-0 flex-1 items-baseline gap-1.5">
                            <span className="min-w-0 truncate font-bold leading-6" title={beatmapset.title}>
                                {beatmapset.title}
                            </span>
                            <span className="shrink-0">·</span>
                            <ArtistLabel artist={beatmapset.artist} trackId={beatmapset.track_id}
                                className="max-w-[40%] text-xs font-semibold"/>
                        </div>
                        <Button type="button"
                            className="pointer-events-auto shrink-0 px-1.5 gap-1 h-6 font-semibold text-xs @min-[64rem]/list-card:hidden"
                            aria-label={`Preview ${beatmapset.title}`}
                            onClick={handlePreview} disabled={!previewBeatmap}>
                            <MdPlayArrow className="size-3.5 shrink-0" aria-hidden="true"/>
                        </Button>
                        <div className="hidden min-w-0 max-w-[40%] shrink-0 @min-[64rem]/list-card:block">
                            <ListBeatmapsetCardDetails beatmapset={beatmapset}/>
                        </div>
                    </div>
                    <div className="flex min-w-0 items-center justify-between gap-2">
                        <div className="flex min-w-0 flex-1 items-center gap-1.5">
                            <BeatmapStatusBadge status={beatmapset.status} size="xs"/>
                            <div className="flex min-w-0 items-center gap-1 overflow-hidden whitespace-nowrap text-xs text-tertiary-600 dark:text-tertiary-400" title={`by ${beatmapset.creator}`}>
                                by <Link href={getUserProfilePath(beatmapset.user_id)}
                                         target="_blank"
                                         rel="noopener noreferrer"
                                         aria-label={`by ${beatmapset.creator}`}
                                         className="pointer-events-auto flex min-w-0 items-center gap-1 font-semibold text-primary-650 dark:text-primary-300 hover:underline">
                                    <InlineUserAvatar avatarUrl={beatmapset.user_profile?.avatar_url}/>
                                    <span className="truncate">{beatmapset.creator}</span>
                                </Link>
                            </div>

                            {beatmapset.source && (
                                <>
                                    <span className="hidden shrink-0 text-xs @min-[64rem]/list-card:inline">·</span>
                                    <span className="hidden min-w-0 truncate text-xs text-tertiary-600 dark:text-tertiary-400 @min-[64rem]/list-card:block" title={beatmapset.source}>{beatmapset.source}</span>
                                </>
                            )}
                        </div>
                        <div className="min-w-0 max-w-[45%] shrink-0 @min-[64rem]/list-card:hidden">
                            <ListBeatmapsetCardDetails beatmapset={beatmapset}/>
                        </div>
                        <div className="ml-auto hidden shrink-0 @min-[64rem]/list-card:block">
                            <div
                                className="flex items-center justify-end gap-1.5 whitespace-nowrap text-xs text-tertiary-600 dark:text-tertiary-400">
                                <div className="flex shrink-0 items-center gap-1">
                                    <MdPlayArrow className="shrink-0" aria-hidden="true"/>
                                    {numberFormat.format(beatmapset.play_count)}
                                </div>
                                <div className="flex shrink-0 items-center gap-1">
                                    <MdFavorite className="shrink-0" aria-hidden="true"/>
                                    {numberFormat.format(beatmapset.favourite_count)}
                                </div>
                                <div className="flex shrink-0 items-center gap-1">
                                    <MdCheckCircle className="shrink-0" aria-hidden="true"/>
                                    {formattedDate && statusDate.value ? (
                                        <time dateTime={statusDate.value}
                                              aria-label={`${statusDate.label}: ${formattedDate}`}>
                                            {formattedDate}
                                        </time>
                                    ) : "-"}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <Link
                href={getBeatmapsetPath(beatmapset.beatmapset_id)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${beatmapset.title}`}
                className="relative z-0 flex w-14 shrink-0 items-center justify-center rounded-r-xl bg-tertiary-100 pl-8 -ml-8 transition-all duration-150 ease-in-out group-hover/beatmapset-card:w-20 group-hover/beatmapset-card:bg-tertiary-200 active:bg-tertiary-300 focus-visible:outline-none dark:bg-tertiary-800 dark:group-hover/beatmapset-card:bg-tertiary-700 dark:active:bg-tertiary-600"
            >
                <MdChevronRight className="size-6 shrink-0 text-tertiary-600 dark:text-tertiary-400 justify-self-end"/>
            </Link>
        </div>
    );
};

export default ListBeatmapsetCard;
