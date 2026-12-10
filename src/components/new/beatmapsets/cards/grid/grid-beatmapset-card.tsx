"use client";

import ArtistLabel from "@/components/new/beatmapsets/details/artist-label";
import {FC, useState} from "react";
import {BeatmapsetSnapshot} from "@/types/beatmapset";
import {MdCheckCircle, MdFavorite, MdPlayArrow} from "react-icons/md";
import {formatTime} from "@/utils/time-utils";
import {Button} from "@/components/ui/button";
import {useBeatmapPreview} from "@/context/preview-context";
import {useMetadataFormat} from "@/hooks/use-metadata-format";
import {cn} from "@/lib/utils";
import {createBeatmapPreviewSelection, getDefaultBeatmapPreview} from "@/lib/beatmap-preview-selection";
import Link from "next/link";
import BeatmapStatusBadge from "@/components/new/beatmapsets/details/beatmap-status-badge";
import {getBeatmapsetStatusDate} from "@/utils/beatmapset-utils";
import {getBeatmapsetPath, getUserProfilePath} from "@/utils/beatmap-utils";
import {GridBeatmapsetCardDetails} from "@/components/new/beatmapsets/cards/grid/grid-beatmapset-card-details";

interface GridBeatmapsetCardProps {
    beatmapset: BeatmapsetSnapshot;
}

const numberFormat = new Intl.NumberFormat("en", {
    notation: "compact",
});

const GridBeatmapsetCard: FC<GridBeatmapsetCardProps> = ({beatmapset}) => {
    const [isHovered, setHover] = useState(false);
    const hover = isHovered && beatmapset.beatmap_snapshots.length > 1;
    const {selectBeatmap} = useBeatmapPreview();
    const format = useMetadataFormat();
    const previewBeatmap = getDefaultBeatmapPreview(beatmapset);
    const statusDate = getBeatmapsetStatusDate(beatmapset);
    const formattedDate = format.date(statusDate.value);

    return (
        <article aria-label={`${format.artist(beatmapset)} — ${format.title(beatmapset)}`} className="group/beatmapset-card relative isolate flex min-w-0 flex-col items-start shrink-0 rounded-xl overflow-hidden self-stretch h-64 has-[>a:focus-visible]:outline-2 has-[>a:focus-visible]:outline-offset-2 has-[>a:focus-visible]:outline-primary-500">
            <Link
                href={getBeatmapsetPath(beatmapset.beatmapset_id)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${format.artist(beatmapset)} — ${format.title(beatmapset)}`}
                className="absolute inset-0 z-0 rounded-xl focus-visible:outline-none"
            />
            <div
                className={cn("pointer-events-none z-20 relative overflow-hidden rounded-b-xl p-2.5 gap-3 flex grow shrink-0 basis-0 self-stretch justify-between transition-[filter] duration-300 ease-in-out bg-tertiary-800 dark:bg-tertiary-950 bg-center bg-no-repeat tracking-[0.25px] before:pointer-events-none before:absolute before:inset-0 before:z-0 before:bg-[linear-gradient(to_bottom,rgba(0,0,0,0.2),transparent_30%,transparent_60%,rgba(0,0,0,0.2))] before:opacity-0 before:transition-opacity before:duration-300 before:ease-in-out group-hover/beatmapset-card:before:opacity-100", {"delay-300": hover})}
                style={{
                    backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0.6), transparent 25%, transparent 50%, rgba(0,0,0,0.8)), url(${beatmapset.covers["cover"]})`,
                    backgroundSize: "100% 100%, 215%",
                }}>
                <div
                    className={cn("relative w-full h-full transition-opacity duration-300 ease-in-out delay-300 z-10", hover && "opacity-0 delay-0")}>
                    <div className="flex w-full justify-between gap-1.5">
                        <BeatmapStatusBadge
                            status={beatmapset.status}
                            size="md"
                        />
                        <div className="flex gap-1.5 items-center">
                            <Button
                                onClick={() => previewBeatmap && selectBeatmap(
                                    createBeatmapPreviewSelection(previewBeatmap, beatmapset)
                                )}
                                disabled={!previewBeatmap}
                                aria-label={`Preview ${format.title(beatmapset)}`}
                                className="pointer-events-auto px-1.5 gap-1 h-6.5 font-semibold text-sm box-border"
                            >
                                <MdPlayArrow className="size-4 shrink-0" aria-hidden="true"/>
                                PREVIEW
                            </Button>
                            <div
                                className="bg-black/80 text-white rounded-lg p-1.5 leading-none text-sm overflow-hidden box-border">
                                {formatTime(previewBeatmap?.total_length ?? 0)}
                            </div>
                        </div>
                    </div>

                    <div className="absolute bottom-0 w-full text-white">
                        <div className="text-lg font-bold leading-6 text-shadow-md text-shadow-black/40">
                            {format.title(beatmapset)}
                        </div>
                        <ArtistLabel artist={format.artist(beatmapset)} trackId={beatmapset.track_id}
                            className="text-sm font-semibold text-shadow-md text-shadow-black/40"/>
                    </div>
                </div>

                <div
                    className={cn("absolute w-full h-full backdrop-blur-sm backdrop-brightness-75 -mt-2.5 -ml-2.5 duration-300 delay-300 z-0", !hover && "opacity-0 delay-0")}/>
            </div>
            <div
                className="pointer-events-none bg-tertiary-100 group-hover/beatmapset-card:bg-tertiary-200 dark:group-hover/beatmapset-card:bg-tertiary-800 dark:text-white dark:bg-tertiary-900 flex gap-3 p-2.5 pt-4.5 -mt-2 self-stretch min-w-24 transition-colors duration-300 ease-in-out overflow-hidden relative tracking-wide z-10">
                <Link href={getUserProfilePath(beatmapset.user_id)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`View ${beatmapset.creator}'s profile`}
                      className="pointer-events-auto shrink-0 size-10 bg-gray-500 rounded-full bg-cover z-10"
                      style={beatmapset.user_profile?.avatar_url ? {backgroundImage: `url(${beatmapset.user_profile.avatar_url})`} : undefined}></Link>
                <div className="overflow-hidden flex-1 truncate z-10">
                    <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                        <div className="text-xs text-tertiary-600 dark:text-tertiary-400">
                            by <Link href={getUserProfilePath(beatmapset.user_id)}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="pointer-events-auto font-semibold text-primary-650 dark:text-primary-300 hover:underline">{beatmapset.creator}</Link>
                        </div>
                        <div className="text-xs text-tertiary-600 dark:text-tertiary-400 text-end flex gap-1.5 justify-end grow">
                            <div className="flex gap-1 items-center">
                                <MdPlayArrow/>
                                {numberFormat.format(beatmapset.play_count)}
                            </div>
                            <div className="flex gap-1 items-center">
                                <MdFavorite/>
                                {numberFormat.format(beatmapset.favourite_count)}
                            </div>
                        </div>
                        <div className="text-xs text-tertiary-600 dark:text-tertiary-400 truncate">
                            {beatmapset.source}
                        </div>
                        <div className="text-xs text-tertiary-600 dark:text-tertiary-400 text-end flex items-center gap-1.5 justify-end grow">
                            <MdCheckCircle className="shrink-0" aria-hidden="true"/>
                            {formattedDate && statusDate.value ? (
                                <time dateTime={statusDate.value} aria-label={`${statusDate.label}: ${formattedDate}`}>
                                    {formattedDate}
                                </time>
                            ) : "-"}
                        </div>
                    </div>
                    <GridBeatmapsetCardDetails
                        beatmapset={beatmapset}
                        onMouseEnter={() => setHover(true)}
                        onMouseLeave={() => setHover(false)}
                    />
                </div>
            </div>
        </article>
    );
};

export default GridBeatmapsetCard;
