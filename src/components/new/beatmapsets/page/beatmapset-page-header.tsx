"use client";

import Link from "next/link";
import ArtistLabel from "@/components/new/beatmapsets/details/artist-label";
import {type ReactNode, useState} from "react";
import {MdImage, MdKeyboardArrowUp, MdOpenInNew, MdPlayArrow, MdVideocam} from "react-icons/md";
import {Button} from "@/components/ui/button";
import {Tooltip, TooltipContent, TooltipTrigger} from "@/components/ui/tooltip";
import {cn} from "@/lib/utils";
import {useBeatmapPreview} from "@/context/preview-context";
import {createBeatmapPreviewSelection} from "@/lib/beatmap-preview-selection";
import BeatmapStatusBadge from "@/components/new/beatmapsets/details/beatmap-status-badge";
import {getUserProfilePath} from "@/utils/beatmap-utils";
import {beatmapsetSearchPaths} from "@/lib/search-url";
import {useMetadataFormat} from "@/hooks/use-metadata-format";
import type {BeatmapSnapshot} from "@/types/beatmap";
import type {BeatmapsetSnapshot} from "@/types/beatmapset";

interface BeatmapsetPageHeaderProps {
    activeBeatmap?: BeatmapSnapshot;
    beatmapset: BeatmapsetSnapshot;
    modeSelector: ReactNode;
}

const BeatmapFeatureIcon = ({children, label}: {children: ReactNode; label: string}) => (
    <Tooltip>
        <TooltipTrigger asChild>
            <span
                aria-label={label}
                className="inline-flex items-center justify-center align-middle text-tertiary-700 outline-none focus-visible:text-primary-500 dark:text-tertiary-300 bg-tertiary-200 dark:bg-tertiary-900 p-1 rounded-sm"
                role="img"
                tabIndex={0}
            >
                {children}
            </span>
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
    </Tooltip>
);

const BeatmapsetPageHeader = ({activeBeatmap, beatmapset, modeSelector}: BeatmapsetPageHeaderProps) => {
    const [coverOpen, setCoverOpen] = useState(false);
    const {selectBeatmap} = useBeatmapPreview();
    const format = useMetadataFormat();
    const hostProfileUrl = getUserProfilePath(beatmapset.user_id);

    return (
        <div className="container mx-auto flex flex-col gap-6 px-4 pt-6">
            <div
                className={cn(
                    "relative overflow-hidden rounded-3xl bg-tertiary-100 bg-cover bg-center bg-no-repeat transition-all duration-250 ease-in-out sm:rounded-4xl dark:bg-tertiary-900",
                    coverOpen ? "h-56 sm:h-104" : "h-12 sm:h-20",
                )}
                style={{backgroundImage: `url(${beatmapset.covers["cover@2x"]})`}}
            >
                <div className="absolute inset-0 z-0 bg-linear-to-t from-black/20 to-black/5"/>
                <div className="relative z-10 flex size-full items-end justify-between gap-1 p-2 sm:gap-4 sm:p-4">
                    <div className="flex items-center gap-2">
                        <BeatmapStatusBadge
                            size="lg"
                            className="max-sm:h-8 max-sm:px-2 max-sm:text-xs"
                            status={beatmapset.status}
                        />
                        {beatmapset.nsfw && (
                            <div className="flex h-8 items-center rounded-3xl bg-red-600 px-2 text-xs font-bold text-white sm:h-12 sm:px-4 sm:text-base">
                                NSFW
                            </div>
                        )}
                    </div>

                    <div className="flex items-center gap-1 sm:gap-4">
                        {activeBeatmap && (
                            <>
                                <Button
                                    asChild
                                    className="size-8 shrink-0 bg-pink-400 p-0 font-semibold hover:bg-pink-300 active:bg-pink-200 sm:h-12 sm:w-auto sm:px-3 lg:px-6"
                                    rounded="3xl"
                                    size="lg"
                                >
                                    <a
                                        aria-label="Open in osu!"
                                        href={activeBeatmap.url}
                                        rel="noopener noreferrer"
                                        target="_blank"
                                    >
                                        <MdOpenInNew className="size-5 shrink-0 sm:size-6"/>
                                        <span className="hidden lg:inline">Open in osu!</span>
                                    </a>
                                </Button>

                                <Button
                                    aria-label={`Preview ${format.title(beatmapset)} (${activeBeatmap.version})`}
                                    className="size-8 shrink-0 p-0 font-semibold sm:h-12 sm:w-auto sm:px-3 lg:px-6"
                                    onClick={() => selectBeatmap(createBeatmapPreviewSelection(activeBeatmap, beatmapset))}
                                    rounded="3xl"
                                    size="lg"
                                >
                                    <MdPlayArrow className="size-5 shrink-0 sm:size-6"/>
                                    <span className="hidden lg:inline">PREVIEW</span>
                                </Button>
                            </>
                        )}

                        <Button
                            aria-expanded={coverOpen}
                            aria-label={coverOpen ? "Collapse beatmap cover" : "Expand beatmap cover"}
                            className="size-8 shrink-0 bg-black/50 p-0 font-semibold hover:bg-black/60 active:bg-black/70 sm:size-12"
                            onClick={() => setCoverOpen((open) => !open)}
                            rounded="3xl"
                            size="lg"
                        >
                            <MdKeyboardArrowUp
                                className={cn("size-5 shrink-0 transition-all sm:size-6", !coverOpen && "rotate-180")}
                            />
                        </Button>
                    </div>
                </div>
            </div>

            <div className="flex min-w-0 flex-col-reverse items-end gap-3 lg:flex-row lg:items-start lg:justify-between lg:gap-4">
                <div className="flex w-full min-w-0 items-center gap-3 lg:flex-1">
                    <Link
                        aria-label={`${beatmapset.creator}'s osu! profile`}
                        className="size-12 shrink-0 rounded-full bg-tertiary-200 bg-cover bg-center sm:size-14 dark:bg-tertiary-800"
                        href={hostProfileUrl}
                        rel="noopener noreferrer"
                        target="_blank"
                        style={{backgroundImage: beatmapset.user_profile?.avatar_url
                            ? `url(${beatmapset.user_profile.avatar_url})`
                            : undefined}}
                    />

                    <div className="flex min-w-0 flex-col">
                        <div className="wrap-anywhere leading-tight">
                            {/* Inline, so the feature icons after it stay on the same line. */}
                            <h1 className="inline">
                                <Link className="text-xl font-bold hover:underline sm:text-2xl" href={beatmapsetSearchPaths.title(beatmapset.title)}>{beatmapset.title}</Link>
                                {" "}
                                {/* "by" stays with the artist, so a long title pushes both to the next line together. */}
                                <span className="inline-flex max-w-full items-baseline gap-[0.25em] text-base sm:text-xl">
                                    {/* A real space for the heading's text; the gap draws the visible one. */}
                                    by{" "}
                                    <ArtistLabel artist={beatmapset.artist} className="min-w-0" href={beatmapsetSearchPaths.artist(beatmapset.artist)} trackId={beatmapset.track_id}/>
                                </span>
                            </h1>
                            {(beatmapset.video || beatmapset.storyboard) && (
                                <span className="ml-2 inline-flex items-center gap-1">
                                    {beatmapset.video && (
                                        <BeatmapFeatureIcon label="Includes video">
                                            <MdVideocam className="size-4"/>
                                        </BeatmapFeatureIcon>
                                    )}
                                    {beatmapset.storyboard && (
                                        <BeatmapFeatureIcon label="Includes storyboard">
                                            <MdImage className="size-4"/>
                                        </BeatmapFeatureIcon>
                                    )}
                                </span>
                            )}
                        </div>
                        <div className="text-tertiary-600 dark:text-tertiary-400">
                            Hosted by&nbsp;
                            <Link
                                className="font-semibold text-primary-500 hover:underline"
                                href={hostProfileUrl}
                                rel="noopener noreferrer"
                                target="_blank"
                            >
                                {beatmapset.creator}
                            </Link>
                        </div>
                    </div>
                </div>

                <div className="shrink-0">{modeSelector}</div>
            </div>
        </div>
    );
};

export default BeatmapsetPageHeader;
