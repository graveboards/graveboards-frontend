"use client";

import {type FC, useEffect, useRef, useState} from "react";
import Link from "next/link";
import {FaCircleNotch} from "react-icons/fa6";
import {
    MdCheckCircle,
    MdErrorOutline,
    MdFavorite,
    MdMusicNote,
    MdOpenInNew,
    MdPerson,
    MdPlayArrow,
    MdRefresh,
} from "react-icons/md";
import type {BeatmapsetPreview} from "@/types/rule";
import type {BeatmapsetSnapshot} from "@/types/beatmapset";
import {API_URL} from "@/lib/constants";
import {cn} from "@/lib/utils";
import {formatTime} from "@/utils/time-utils";
import {getBeatmapsetStatusDate} from "@/utils/beatmapset-utils";
import {getBeatmapsetPath, getUserProfilePath} from "@/utils/beatmap-utils";
import {createBeatmapPreviewSelection, getDefaultBeatmapPreview} from "@/lib/beatmap-preview-selection";
import {useBeatmapPreview} from "@/context/preview-context";
import {useMetadataFormat} from "@/hooks/use-metadata-format";
import {Button} from "@/components/ui/button";
import ArtistLabel from "@/components/new/beatmapsets/details/artist-label";
import BeatmapStatusBadge from "@/components/new/beatmapsets/details/beatmap-status-badge";
import {GridBeatmapsetCardDetails} from "@/components/new/beatmapsets/cards/grid/grid-beatmapset-card-details";

export type BeatmapPreviewStatus = "idle" | "invalid" | "loading" | "ready" | "not_found" | "error";

interface RequestBeatmapsetCardProps {
    open?: boolean;
    status: BeatmapPreviewStatus;
    beatmapsetId: number;
    beatmapset?: BeatmapsetPreview;
    beatmapsetBlocked?: boolean;
    errorMessage?: string | null;
    onPreview?: () => void;
    onRetry: () => void;
}

const numberFormat = new Intl.NumberFormat("en", {
    notation: "compact",
});

const ARCHIVED_PREVIEW_QUERY = new URLSearchParams({
    "include[snapshot_number]": "true",
    "include[beatmap_snapshots][beatmap_id]": "true",
    "include[beatmap_snapshots][beatmapset_id]": "true",
    "include[beatmap_snapshots][snapshot_number]": "true",
    "include[beatmap_snapshots][mode]": "true",
    "include[beatmap_snapshots][version]": "true",
    "include[beatmap_snapshots][difficulty_rating]": "true",
    "include[beatmap_snapshots][total_length]": "true",
}).toString();

/** Request-dialog beatmapset preview card styled after GridBeatmapsetCard. */
const RequestBeatmapsetCard: FC<RequestBeatmapsetCardProps> = ({
    open = true,
    status,
    beatmapsetId,
    beatmapset,
    beatmapsetBlocked = false,
    errorMessage,
    onPreview,
    onRetry,
}) => {
    const [isHovered, setHover] = useState(false);
    const [resolvingPreview, setResolvingPreview] = useState(false);
    const previewAbortRef = useRef<AbortController | null>(null);
    const {selectBeatmap} = useBeatmapPreview();
    const format = useMetadataFormat();
    const activeBeatmapsetId = beatmapset?.beatmapset_id;

    useEffect(() => {
        if (!open) {
            previewAbortRef.current?.abort();
            previewAbortRef.current = null;
            setResolvingPreview(false);
        }

        return () => {
            previewAbortRef.current?.abort();
            previewAbortRef.current = null;
            setResolvingPreview(false);
        };
    }, [activeBeatmapsetId, open]);

    const handlePreview = async () => {
        if (!open || !beatmapset || resolvingPreview) return;
        const fallbackBeatmap = getDefaultBeatmapPreview(beatmapset);
        if (!fallbackBeatmap) return;

        let targetBeatmapset: BeatmapsetSnapshot = beatmapset;
        let targetBeatmap = fallbackBeatmap;

        if (beatmapset.is_archived && (beatmapset.snapshot_number ?? 0) <= 0) {
            previewAbortRef.current?.abort();
            const controller = new AbortController();
            previewAbortRef.current = controller;
            setResolvingPreview(true);
            try {
                const response = await fetch(
                    `${API_URL}/beatmapsets/${beatmapset.beatmapset_id}/snapshots/latest?${ARCHIVED_PREVIEW_QUERY}`,
                    {signal: controller.signal},
                );
                if (controller.signal.aborted) return;
                if (response.ok) {
                    const archived = await response.json() as Partial<BeatmapsetSnapshot>;
                    if (controller.signal.aborted) return;
                    if (
                        typeof archived.snapshot_number === "number"
                        && archived.snapshot_number > 0
                        && Array.isArray(archived.beatmap_snapshots)
                        && archived.beatmap_snapshots.length > 0
                    ) {
                        const merged: BeatmapsetSnapshot = {
                            ...beatmapset,
                            snapshot_number: archived.snapshot_number,
                            beatmap_snapshots: archived.beatmap_snapshots,
                        };
                        const resolvedDefault = getDefaultBeatmapPreview(merged);
                        if (resolvedDefault) {
                            targetBeatmapset = merged;
                            targetBeatmap = resolvedDefault;
                        }
                    }
                }
            } catch {
                if (controller.signal.aborted) return;
                // Fall back to the ephemeral audio-only preview when the snapshot fetch fails.
            } finally {
                if (previewAbortRef.current === controller) {
                    previewAbortRef.current = null;
                    setResolvingPreview(false);
                }
            }
            if (controller.signal.aborted) return;
        }

        selectBeatmap(createBeatmapPreviewSelection(targetBeatmap, targetBeatmapset));
        onPreview?.();
    };

    if (status === "ready" && beatmapset) {
        const hover = isHovered && beatmapset.beatmap_snapshots.length > 1;
        const previewBeatmap = getDefaultBeatmapPreview(beatmapset);
        const statusDate = getBeatmapsetStatusDate(beatmapset);
        const formattedDate = format.date(statusDate.value);

        return (
            <div
                className={cn(
                    "group/beatmapset-card relative isolate flex h-64 min-w-0 shrink-0 flex-col items-start self-stretch overflow-hidden rounded-xl ring-1 has-[>a:focus-visible]:outline-2 has-[>a:focus-visible]:outline-offset-2 has-[>a:focus-visible]:outline-primary-500",
                    beatmapsetBlocked
                        ? "ring-red-500/70"
                        : "ring-tertiary-300/80 dark:ring-tertiary-700/80",
                )}
            >
                <Link
                    href={getBeatmapsetPath(beatmapset.beatmapset_id)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${format.artist(beatmapset)} — ${format.title(beatmapset)}`}
                    className="absolute inset-0 z-0 rounded-xl focus-visible:outline-none"
                />
                <div
                    className={cn(
                        "pointer-events-none relative z-20 flex grow shrink-0 basis-0 justify-between gap-3 self-stretch overflow-hidden rounded-b-xl bg-tertiary-800 bg-center bg-no-repeat p-2.5 tracking-[0.25px] transition-[filter] duration-300 ease-in-out before:pointer-events-none before:absolute before:inset-0 before:z-0 before:bg-[linear-gradient(to_bottom,rgba(0,0,0,0.2),transparent_30%,transparent_60%,rgba(0,0,0,0.2))] before:opacity-0 before:transition-opacity before:duration-300 before:ease-in-out group-hover/beatmapset-card:before:opacity-100 dark:bg-tertiary-950",
                        {"delay-300": hover},
                    )}
                    style={{
                        backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0.6), transparent 25%, transparent 50%, rgba(0,0,0,0.8)), url(${beatmapset.covers?.cover ?? ""})`,
                        backgroundSize: "100% 100%, 215%",
                    }}
                >
                    <div className={cn("relative z-10 h-full w-full transition-opacity duration-300 ease-in-out delay-300", hover && "opacity-0 delay-0")}>
                        <div className="flex w-full justify-between gap-1.5">
                            {beatmapset.status ? (
                                <BeatmapStatusBadge status={beatmapset.status} size="md"/>
                            ) : <span/>}
                            <div className="flex items-center gap-1.5">
                                <Button
                                    type="button"
                                    onClick={() => void handlePreview()}
                                    disabled={!previewBeatmap || resolvingPreview}
                                    aria-label={`Preview ${format.title(beatmapset)}`}
                                    className="pointer-events-auto box-border h-6.5 gap-1 px-1.5 text-sm font-semibold"
                                >
                                    {resolvingPreview
                                        ? <FaCircleNotch className="size-3.5 shrink-0 animate-spin" aria-hidden="true"/>
                                        : <MdPlayArrow className="size-4 shrink-0" aria-hidden="true"/>}
                                    PREVIEW
                                </Button>
                                <div className="box-border overflow-hidden rounded-lg bg-black/80 p-1.5 text-sm leading-none text-white">
                                    {formatTime(previewBeatmap?.total_length ?? 0)}
                                </div>
                            </div>
                        </div>

                        <div className="absolute bottom-0 w-full text-white">
                            <div className="truncate text-lg font-bold leading-6 text-shadow-md text-shadow-black/40" title={format.title(beatmapset)}>
                                {format.title(beatmapset)}
                            </div>
                            <ArtistLabel
                                artist={format.artist(beatmapset)}
                                trackId={beatmapset.track_id}
                                className="text-sm font-semibold text-shadow-md text-shadow-black/40"
                            />
                        </div>
                    </div>

                    <div
                        className={cn(
                            "absolute -mt-2.5 -ml-2.5 z-0 h-full w-full backdrop-blur-sm backdrop-brightness-75 duration-300 delay-300",
                            !hover && "opacity-0 delay-0",
                        )}
                    />
                </div>

                <div className="pointer-events-none relative z-10 -mt-2 flex min-w-24 gap-3 self-stretch overflow-hidden bg-tertiary-100 p-2.5 pt-4.5 tracking-wide transition-colors duration-300 ease-in-out group-hover/beatmapset-card:bg-tertiary-200 dark:bg-tertiary-850 dark:text-white dark:group-hover/beatmapset-card:bg-tertiary-800">
                    <Link
                        href={getUserProfilePath(beatmapset.user_id)}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`View ${beatmapset.creator}'s profile`}
                        className="pointer-events-auto z-10 flex size-10 shrink-0 items-center justify-center rounded-full bg-tertiary-200 bg-cover bg-center text-tertiary-600 dark:bg-tertiary-750 dark:text-tertiary-400"
                        style={beatmapset.user_profile?.avatar_url ? {backgroundImage: `url(${beatmapset.user_profile.avatar_url})`} : undefined}
                    >
                        {!beatmapset.user_profile?.avatar_url && <MdPerson className="size-6" aria-hidden="true"/>}
                    </Link>

                    <div className="z-10 flex-1 overflow-hidden truncate">
                        <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                            <div className="truncate text-xs text-tertiary-600 dark:text-tertiary-400">
                                by{" "}
                                <Link
                                    href={getUserProfilePath(beatmapset.user_id)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="pointer-events-auto font-semibold text-primary-650 hover:underline dark:text-primary-300"
                                >
                                    {beatmapset.creator}
                                </Link>
                            </div>
                            <div className="flex grow justify-end gap-1.5 text-end text-xs text-tertiary-600 dark:text-tertiary-400">
                                <div className="flex items-center gap-1">
                                    <MdPlayArrow aria-hidden="true"/>
                                    {numberFormat.format(beatmapset.play_count ?? 0)}
                                </div>
                                <div className="flex items-center gap-1">
                                    <MdFavorite aria-hidden="true"/>
                                    {numberFormat.format(beatmapset.favourite_count ?? 0)}
                                </div>
                            </div>
                            <div className="truncate text-xs text-tertiary-600 dark:text-tertiary-400">
                                {beatmapset.source}
                            </div>
                            <div className="flex grow items-center justify-end gap-1.5 text-end text-xs text-tertiary-600 dark:text-tertiary-400">
                                <MdCheckCircle className="shrink-0" aria-hidden="true"/>
                                {formattedDate && statusDate.value ? (
                                    <time dateTime={statusDate.value} aria-label={`${statusDate.label}: ${formattedDate}`}>
                                        {formattedDate}
                                    </time>
                                ) : "-"}
                            </div>
                        </div>

                        {beatmapset.beatmap_snapshots.length > 0 && (
                            <GridBeatmapsetCardDetails
                                beatmapset={beatmapset}
                                onMouseEnter={() => setHover(true)}
                                onMouseLeave={() => setHover(false)}
                            />
                        )}
                    </div>
                </div>
            </div>
        );
    }

    const isLoading = status === "loading";
    const isInvalid = status === "invalid";
    const isNotFound = status === "not_found";
    const isError = status === "error";
    const isFailure = isInvalid || isNotFound || isError;

    const badgeText = isLoading
        ? "LOADING"
        : isInvalid
            ? "INVALID LINK"
            : isNotFound
                ? "NOT FOUND"
                : isError
                    ? "UNAVAILABLE"
                    : "BEATMAPSET";

    const headline = isInvalid
        ? "Not a valid osu! beatmapset URL"
        : isNotFound
            ? `Beatmapset #${beatmapsetId} wasn't found on osu!`
            : isError
                ? "Couldn't load beatmapset from osu!"
                : "No beatmap selected";

    const subtitle = isInvalid
        ? "Use a link like https://osu.ppy.sh/beatmapsets/1281388"
        : isNotFound
            ? "Double-check the beatmapset link or try a different map."
            : isError
                ? (errorMessage || "osu! API is temporarily unavailable. Try again in a moment.")
                : "Paste an osu! beatmapset link above to preview it and check queue rules";

    return (
        <div
            className={cn(
                "relative isolate flex h-64 min-w-0 shrink-0 flex-col items-start self-stretch overflow-hidden rounded-xl border border-dashed bg-tertiary-100 transition-colors dark:bg-tertiary-850",
                isInvalid || isNotFound
                    ? "border-red-500/60"
                    : isError
                        ? "border-amber-500/60"
                        : "border-tertiary-300 dark:border-tertiary-700",
            )}
        >
            <div className="relative z-20 flex grow shrink-0 basis-0 flex-col justify-between self-stretch overflow-hidden rounded-b-xl bg-tertiary-200/80 p-2.5 dark:bg-tertiary-800/80">
                <div className="flex w-full items-center justify-between gap-1.5">
                    <span
                        className={cn(
                            "inline-flex h-6.5 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold",
                            isLoading
                                ? "bg-primary-500/15 text-primary-600 dark:text-primary-300"
                                : isInvalid || isNotFound
                                    ? "bg-red-500/15 text-red-600 dark:text-red-400"
                                    : isError
                                        ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                        : "bg-tertiary-300/60 text-tertiary-700 dark:bg-tertiary-700/80 dark:text-tertiary-300",
                        )}
                    >
                        {isLoading ? (
                            <FaCircleNotch className="size-3 animate-spin" aria-hidden="true"/>
                        ) : isFailure ? (
                            <MdErrorOutline className="size-3.5" aria-hidden="true"/>
                        ) : (
                            <MdMusicNote className="size-3.5" aria-hidden="true"/>
                        )}
                        {badgeText}
                    </span>

                    <div className="flex items-center gap-1.5">
                        {isError && (
                            <Button
                                type="button"
                                onClick={onRetry}
                                className="box-border h-6.5 gap-1 px-2 text-xs font-semibold"
                            >
                                <MdRefresh className="size-3.5" aria-hidden="true"/>
                                RETRY
                            </Button>
                        )}
                        {(isNotFound || isError) && beatmapsetId > 0 ? (
                            <Link
                                href={getBeatmapsetPath(beatmapsetId)}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Open beatmapset ${beatmapsetId} on osu!`}
                                className="flex size-6.5 items-center justify-center rounded-lg bg-tertiary-300/80 text-tertiary-800 transition-colors hover:bg-tertiary-300 dark:bg-tertiary-700 dark:text-white dark:hover:bg-tertiary-600"
                            >
                                <MdOpenInNew className="size-3.5" aria-hidden="true"/>
                            </Link>
                        ) : (
                            <div className="flex items-center gap-1.5" aria-hidden="true">
                                <span className={cn("h-6.5 w-20 rounded-lg bg-tertiary-300/70 dark:bg-tertiary-700/80", isLoading && "animate-pulse")}/>
                                <span className={cn("h-6.5 w-11 rounded-lg bg-tertiary-300/70 dark:bg-tertiary-700/80", isLoading && "animate-pulse")}/>
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex flex-col gap-1.5">
                    {isLoading ? (
                        <>
                            <div className="h-5 w-3/5 animate-pulse rounded bg-tertiary-300 dark:bg-tertiary-700"/>
                            <div className="h-3.5 w-2/5 animate-pulse rounded bg-tertiary-300/80 dark:bg-tertiary-700/80"/>
                        </>
                    ) : (
                        <>
                            <div className="text-base font-bold leading-snug text-tertiary-700 dark:text-tertiary-200">
                                {headline}
                            </div>
                            <div className="text-xs font-medium text-tertiary-600 dark:text-tertiary-400">
                                {subtitle}
                            </div>
                        </>
                    )}
                </div>
            </div>

            <div className="relative z-10 -mt-2 flex h-24 shrink-0 gap-3 self-stretch bg-tertiary-100 p-2.5 pt-4.5 dark:bg-tertiary-850">
                <div
                    className={cn(
                        "flex size-10 shrink-0 items-center justify-center rounded-full bg-tertiary-200 text-tertiary-500 dark:bg-tertiary-750 dark:text-tertiary-400",
                        isLoading && "animate-pulse",
                    )}
                >
                    <MdPerson className="size-5" aria-hidden="true"/>
                </div>
                <div className={cn("flex min-w-0 flex-1 flex-col justify-between", isLoading && "animate-pulse")}>
                    <div className="grid grid-cols-2 gap-x-2 gap-y-1.5">
                        <div className="h-3 w-24 rounded bg-tertiary-200 dark:bg-tertiary-750"/>
                        <div className="ml-auto h-3 w-16 rounded bg-tertiary-200 dark:bg-tertiary-750"/>
                        <div className="h-3 w-20 rounded bg-tertiary-200/80 dark:bg-tertiary-750/80"/>
                        <div className="ml-auto h-3 w-14 rounded bg-tertiary-200/80 dark:bg-tertiary-750/80"/>
                    </div>
                    <div className="flex items-center gap-1" aria-hidden="true">
                        {[1, 2, 3, 4, 5].map(bar => (
                            <span key={bar} className="h-3.5 w-1.5 rounded-full bg-tertiary-200 dark:bg-tertiary-750"/>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default RequestBeatmapsetCard;
