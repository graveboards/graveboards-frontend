"use client";

import ArtistLabel from "@/components/new/beatmapsets/details/artist-label";
import React, {FC} from "react";
import {MdChevronRight, MdPlayArrow} from "react-icons/md";
import {formatTime} from "@/utils/time-utils";
import {Button} from "@/components/ui/button";
import {useBeatmapPreview} from "@/context/preview-context";
import {useMetadataFormat} from "@/hooks/use-metadata-format";
import {BeatmapSnapshot} from "@/types/beatmap";
import {ListBeatmapCardDetails} from "./list-beatmap-card-details";
import {ColorUtils} from "@/utils/color-utils";
import RulesetIcon from "@/components/new/icons/rulesets";
import {createBeatmapPreviewSelection} from "@/lib/beatmap-preview-selection";
import Link from "next/link";
import {getBeatmapPath, getUserProfilePath} from "@/utils/beatmap-utils";
import BeatmapStatusBadge from "@/components/new/beatmapsets/details/beatmap-status-badge";
import {InlineUserAvatar} from "@/components/new/users/inline-user-avatar";

interface ListBeatmapCardProps {
    beatmap: BeatmapSnapshot;
}

const ListBeatmapCard: FC<ListBeatmapCardProps> = ({beatmap}) => {
    const {selectBeatmap} = useBeatmapPreview();
    const format = useMetadataFormat();
    const beatmapset = beatmap.beatmapset_snapshots[0];

    if (!beatmapset) return null;

    const mappers = beatmap.owner_profiles?.length > 0
        ? beatmap.owner_profiles
        : [{
            user_id: beatmapset.user_id,
            username: beatmapset.creator,
            avatar_url: beatmapset.user_profile?.avatar_url,
        }];
    const beatmapPath = getBeatmapPath(beatmap, beatmapset.beatmapset_id);
    const difficultyColor = ColorUtils.forStarRating(beatmap.difficulty_rating);
    const difficultyTextColor = ColorUtils.forStarRatingText(beatmap.difficulty_rating);
    const showHost = !mappers.some(mapper => mapper.user_id === beatmapset.user_id);
    const stats = [
        {label: "AR", value: beatmap.ar},
        {label: "CS", value: beatmap.cs},
        {label: "OD", value: beatmap.accuracy},
        {label: "HP", value: beatmap.drain},
    ];
    const handlePreview = () => selectBeatmap(createBeatmapPreviewSelection(beatmap, beatmapset));

    return (
        <article aria-label={`${format.artist(beatmapset)} — ${format.title(beatmapset)} (${beatmap.version})`} className="relative flex min-w-0 rounded-xl p-px" style={{backgroundColor: difficultyColor}}>
            <div className="@container/list-card group/beatmap-card relative isolate flex min-h-16 min-w-0 grow overflow-hidden rounded-xl has-[>a:focus-visible]:outline-2 has-[>a:focus-visible]:outline-offset-2 has-[>a:focus-visible]:outline-primary-500">
                <Link href={beatmapPath}
                      target="_blank" rel="noopener noreferrer"
                      aria-label={`${format.artist(beatmapset)} — ${format.title(beatmapset)} (${beatmap.version})`}
                      className="absolute inset-0 z-0 rounded-xl focus-visible:outline-none"/>
                <div className="pointer-events-none relative z-10 -mr-8 flex w-14 shrink-0 items-center justify-center rounded-l-xl pr-8 text-xs"
                     style={{backgroundColor: difficultyColor, color: difficultyTextColor}}>
                    <RulesetIcon ruleset={beatmap.mode}/>
                </div>
                <div className="pointer-events-none relative z-20 hidden w-56 shrink-0 flex-col items-end justify-end gap-1.5 rounded-l-xl bg-tertiary-800 bg-center bg-no-repeat bg-size-[215%] p-2 pr-4 dark:bg-tertiary-950 @min-[64rem]/list-card:flex"
                     style={{backgroundImage: `url(${beatmapset.covers["cover"]})`}}>
                    <div className="flex gap-1.5">
                        <Button className="pointer-events-auto px-1.5 gap-1 h-6.5 font-semibold text-sm"
                                onClick={handlePreview} aria-label={`Preview ${format.title(beatmapset)} (${beatmap.version})`}>
                            <MdPlayArrow className="size-4 shrink-0" aria-hidden="true"/>
                        </Button>
                        <div className="max-h-7 overflow-hidden rounded-lg bg-black/80 p-1.5 text-sm leading-none text-white">
                            {formatTime(beatmap.total_length)}
                        </div>
                    </div>
                </div>
                <div className="pointer-events-none relative z-10 min-w-0 flex-1 rounded-xl bg-tertiary-50 px-3 py-2 tracking-wide transition-colors duration-300 ease-in-out group-hover/beatmap-card:bg-tertiary-200 dark:bg-tertiary-900 dark:text-white dark:group-hover/beatmap-card:bg-tertiary-800 @min-[40rem]/list-card:px-4 @min-[64rem]/list-card:-ml-2">
                    <div className="flex h-full min-w-0 flex-col justify-center gap-1.5 @min-[40rem]/list-card:gap-0.5">
                        <div className="flex min-w-0 items-center justify-between gap-2">
                            <div className="flex min-w-0 flex-1 items-baseline gap-1.5">
                                <span className="min-w-0 truncate font-bold leading-6" title={format.title(beatmapset)}>{format.title(beatmapset)}</span>
                                <span className="shrink-0">·</span>
                                <ArtistLabel artist={format.artist(beatmapset)} trackId={beatmapset.track_id}
                                    className="max-w-[40%] text-xs font-semibold"/>
                            </div>
                            <Button className="pointer-events-auto h-6 shrink-0 gap-1 px-1.5 text-xs font-semibold @min-[64rem]/list-card:hidden"
                                    onClick={handlePreview} aria-label={`Preview ${format.title(beatmapset)} (${beatmap.version})`}>
                                <MdPlayArrow className="size-3.5 shrink-0" aria-hidden="true"/>
                            </Button>
                            <div className="hidden min-w-0 max-w-[40%] shrink-0 @min-[64rem]/list-card:block">
                                <ListBeatmapCardDetails beatmap={beatmap}/>
                            </div>
                        </div>
                        <div className="flex min-w-0 items-center justify-between gap-2">
                            <div className="flex min-w-0 flex-1 items-center gap-1.5">
                                <BeatmapStatusBadge status={beatmap.status} size="xs" collapseAt="sm" collapseRelativeTo="container"/>
                                <div className="flex min-w-0 items-center gap-1 overflow-hidden whitespace-nowrap text-xs text-tertiary-600 dark:text-tertiary-400"
                                     title={`Mapped by ${mappers.map(mapper => mapper.username).join(", ")}`}>
                                    by <Link href={getUserProfilePath(mappers[0].user_id)}
                                             target="_blank" rel="noopener noreferrer"
                                             className="pointer-events-auto flex min-w-0 items-center gap-1 font-semibold text-primary-650 hover:underline dark:text-primary-300">
                                        <InlineUserAvatar avatarUrl={mappers[0].avatar_url}/>
                                        <span className="truncate">{mappers[0].username}</span>
                                    </Link>
                                    {mappers.length > 1 && <>
                                        <div className="hidden shrink-0 -space-x-2 @min-[64rem]/list-card:flex">
                                            {mappers.slice(1, 5).map(profile => (
                                                <Link key={profile.user_id} href={getUserProfilePath(profile.user_id)}
                                                      target="_blank" rel="noopener noreferrer"
                                                      aria-label={`View ${profile.username}'s profile`}
                                                      className="pointer-events-auto size-4 shrink-0 rounded-full ring-2 ring-tertiary-50 transition-shadow duration-300 group-hover/beatmap-card:ring-tertiary-200 dark:ring-tertiary-900 dark:group-hover/beatmap-card:ring-tertiary-800">
                                                    <InlineUserAvatar avatarUrl={profile.avatar_url}/>
                                                </Link>
                                            ))}
                                        </div>
                                        <span className="shrink-0">+{mappers.length - 1}</span>
                                    </>}
                                </div>
                                {showHost && (
                                    <div className="hidden min-w-0 items-center gap-1 overflow-hidden whitespace-nowrap text-xs text-tertiary-600 dark:text-tertiary-400 @min-[80rem]/list-card:flex">
                                        hosted by <Link href={getUserProfilePath(beatmapset.user_id)}
                                                 target="_blank" rel="noopener noreferrer"
                                                 className="pointer-events-auto flex min-w-0 items-center gap-1 font-semibold text-primary-650 hover:underline dark:text-primary-300">
                                            <InlineUserAvatar avatarUrl={beatmapset.user_profile?.avatar_url}/>
                                            <span className="truncate">{beatmapset.creator}</span>
                                        </Link>
                                    </div>
                                )}
                            </div>
                            <div className="min-w-0 max-w-[45%] shrink-0 @min-[64rem]/list-card:hidden">
                                <ListBeatmapCardDetails beatmap={beatmap}/>
                            </div>
                            <dl className="hidden shrink-0 items-center gap-3 text-xs text-tertiary-600 dark:text-tertiary-400 @min-[64rem]/list-card:flex">
                                {stats.map(({label, value}) => (
                                    <div key={label} className="flex items-center gap-1">
                                        <dt>{label}</dt>
                                        <dd className="font-semibold">{Number(value.toFixed(1))}</dd>
                                    </div>
                                ))}
                            </dl>
                        </div>
                    </div>
                </div>
                <Link href={beatmapPath} target="_blank" rel="noopener noreferrer" aria-label={`Open ${beatmap.version}`}
                      className="relative z-0 -ml-8 flex w-14 shrink-0 items-center justify-center rounded-r-xl pl-8 transition-all duration-150 ease-in-out group-hover/beatmap-card:w-20 focus-visible:outline-none"
                      style={{backgroundColor: difficultyColor, color: difficultyTextColor}}>
                    <MdChevronRight className="size-6 shrink-0" aria-hidden="true"/>
                </Link>
            </div>
        </article>
    );
};

export default ListBeatmapCard;
