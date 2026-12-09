"use client";

import ArtistLabel from "@/components/new/beatmapsets/details/artist-label";
import {FC} from "react";
import {MdCheckCircle, MdFavorite, MdPlayArrow} from "react-icons/md";
import {formatTime} from "@/utils/time-utils";
import {Button} from "@/components/ui/button";
import {useBeatmapPreview} from "@/context/preview-context";
import {useMetadataFormat} from "@/hooks/use-metadata-format";
import {BeatmapSnapshot} from "@/types/beatmap";
import {createBeatmapPreviewSelection} from "@/lib/beatmap-preview-selection";
import Link from "next/link";
import BeatmapStatusBadge from "@/components/new/beatmapsets/details/beatmap-status-badge";
import {getBeatmapsetStatusDate} from "@/utils/beatmapset-utils";
import {GridBeatmapCardDetails} from "@/components/new/beatmaps/cards/grid/grid-beatmap-card-details";
import {getBeatmapPath, getUserProfilePath} from "@/utils/beatmap-utils";
import {ColorUtils} from "@/utils/color-utils";

interface GridBeatmapCardProps {
    beatmap: BeatmapSnapshot;
}

const numberFormat = new Intl.NumberFormat("en", {
    notation: "compact",
});

const GridBeatmapCard: FC<GridBeatmapCardProps> = ({beatmap}) => {
    const {selectBeatmap} = useBeatmapPreview();
    const format = useMetadataFormat();
    const beatmapset = beatmap.beatmapset_snapshots[0];

    if (!beatmapset) return null;

    const statusDate = getBeatmapsetStatusDate(beatmapset);
    const formattedDate = format.date(statusDate.value);

    return (
        <article aria-label={`${format.artist(beatmapset)} — ${format.title(beatmapset)} (${beatmap.version})`}
            className="relative flex min-w-0 p-px rounded-xl"
            style={{backgroundColor: ColorUtils.forStarRating(beatmap.difficulty_rating)}}
        >
            <div className="group/beatmap-card relative isolate flex min-w-0 flex-col items-start shrink-0 rounded-xl overflow-hidden self-stretch h-64 has-[>a:focus-visible]:outline-2 has-[>a:focus-visible]:outline-offset-2 has-[>a:focus-visible]:outline-primary-500 grow">
                <Link
                    href={getBeatmapPath(beatmap, beatmapset.beatmapset_id)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${format.artist(beatmapset)} — ${format.title(beatmapset)}`}
                    className="absolute inset-0 z-0 rounded-xl focus-visible:outline-none"
                />
                <div
                    className="pointer-events-none z-20 relative overflow-hidden rounded-b-xl p-2.5 gap-3 flex grow shrink-0 basis-0 self-stretch justify-between transition-[filter] duration-300 ease-in-out bg-tertiary-800 dark:bg-tertiary-950 bg-center bg-no-repeat tracking-[0.25px] before:pointer-events-none before:absolute before:inset-0 before:z-0 before:bg-[linear-gradient(to_bottom,rgba(0,0,0,0.2),transparent_30%,transparent_60%,rgba(0,0,0,0.2))] before:opacity-0 before:transition-opacity before:duration-300 before:ease-in-out group-hover/beatmap-card:before:opacity-100"
                    style={{
                        backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0.6), transparent 25%, transparent 50%, rgba(0,0,0,0.8)), url(${beatmapset.covers["cover"]})`,
                        backgroundSize: "100% 100%, 215%",
                    }}>
                    <div
                        className="relative w-full h-full transition-opacity duration-300 ease-in-out delay-300 z-10">
                        <div className="flex w-full justify-between gap-1.5">
                            <BeatmapStatusBadge
                                status={beatmap.status}
                                size="md"
                            />
                            <div className="flex gap-1.5 items-center">
                                <Button
                                    onClick={() => selectBeatmap(
                                        createBeatmapPreviewSelection(beatmap, beatmapset)
                                    )}
                                    aria-label={`Preview ${format.title(beatmapset)} (${beatmap.version})`}
                                    className="pointer-events-auto px-1.5 gap-1 h-6.5 font-semibold text-sm box-border"
                                >
                                    <MdPlayArrow className="size-4 shrink-0" aria-hidden="true"/>
                                    PREVIEW
                                </Button>
                                <div
                                    className="bg-black/80 text-white rounded-lg p-1.5 leading-none text-sm overflow-hidden box-border">
                                    {formatTime(beatmap.total_length)}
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

                </div>
                <div
                    className="pointer-events-none bg-tertiary-100 group-hover/beatmap-card:bg-tertiary-200 dark:group-hover/beatmap-card:bg-tertiary-800 dark:text-white dark:bg-tertiary-900 flex gap-3 p-2.5 pt-4.5 -mt-2 self-stretch min-w-24 transition-colors duration-300 ease-in-out overflow-hidden relative tracking-wide z-10">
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
                        <GridBeatmapCardDetails beatmap={beatmap}/>
                    </div>
                </div>
            </div>
        </article>
    );
};

export default GridBeatmapCard;
