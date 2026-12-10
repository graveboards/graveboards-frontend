"use client";

import Link from "next/link";
import React from "react";
import {Popover} from "radix-ui";
import RulesetIcon from "@/components/new/icons/rulesets";
import {ColorUtils} from "@/utils/color-utils";
import {formatTime} from "@/utils/time-utils";
import {getUserProfilePath} from "@/utils/beatmap-utils";
import type {BeatmapSnapshot} from "@/types/beatmap";
import type {BeatmapsetSnapshot} from "@/types/beatmapset";

interface BeatmapHeaderProps {
    beatmap: BeatmapSnapshot;
    beatmapset: BeatmapsetSnapshot;
}

const getDarkTextColor = (difficulty: number) => difficulty >= 6.5
    ? ColorUtils.forStarRatingTextDark(difficulty)
    : ColorUtils.forStarRatingText(difficulty);

const MapperLink = ({profile}: {profile: {avatar_url?: string; user_id?: number; username?: string}}) => {
    const username = profile.username ?? "Unknown mapper";
    const content = (
        <>
            <span
                aria-hidden
                className="size-7 shrink-0 rounded-full bg-tertiary-200 bg-cover bg-center dark:bg-tertiary-700"
                style={{backgroundImage: profile.avatar_url ? `url(${profile.avatar_url})` : undefined}}
            />
            <span>{username}</span>
        </>
    );

    return profile.user_id ? (
        <Link
            className="inline-flex items-center gap-1 align-middle font-semibold text-primary-500 hover:underline"
            href={getUserProfilePath(profile.user_id)}
            rel="noopener noreferrer"
            target="_blank"
        >
            {content}
        </Link>
    ) : <span className="inline-flex items-center gap-1 align-middle font-semibold text-primary-500">{content}</span>;
};

const BeatmapHeader = ({beatmap, beatmapset}: BeatmapHeaderProps) => {
    const color = ColorUtils.forStarRating(beatmap.difficulty_rating);
    const darkColor = ColorUtils.forStarRatingDark(beatmap.difficulty_rating);
    const mappers = beatmap.owner_profiles.length > 0
        ? beatmap.owner_profiles
        : [{
            avatar_url: beatmapset.user_profile?.avatar_url,
            user_id: beatmapset.user_id,
            username: beatmapset.creator,
        }];
    const visibleMappers = mappers.slice(0, 3);
    const hiddenMapperCount = mappers.length - visibleMappers.length;

    return (
        <div className="flex flex-col items-stretch justify-between gap-3 lg:flex-row lg:items-center">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
                <div
                    className="text-2xl text-(--ruleset-color) dark:text-(--ruleset-dark-color)"
                    style={{
                        "--ruleset-color": color,
                        "--ruleset-dark-color": darkColor,
                    } as React.CSSProperties}
                >
                    <RulesetIcon ruleset={beatmap.mode}/>
                </div>

                <div
                    className="whitespace-nowrap rounded-full bg-(--badge-background) px-2 py-0.5 font-semibold text-(--badge-text) select-none dark:bg-(--badge-dark-background) dark:text-(--badge-dark-text)"
                    style={{
                        "--badge-background": color,
                        "--badge-text": ColorUtils.forStarRatingText(beatmap.difficulty_rating),
                        "--badge-dark-background": darkColor,
                        "--badge-dark-text": getDarkTextColor(beatmap.difficulty_rating),
                    } as React.CSSProperties}
                >
                    ★ {beatmap.difficulty_rating.toFixed(2)}
                </div>

                <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
                    <h2 className="text-lg break-words">{beatmap.version}</h2>
                    <div className="min-w-0 text-tertiary-600 dark:text-tertiary-400">
                        Mapped by&nbsp;
                        {visibleMappers.map((profile, index) => (
                            <React.Fragment
                                key={profile.user_id ?? profile.id ?? `${profile.username}-${index}`}
                            >
                                {index > 0 && ", "}
                                <MapperLink profile={profile}/>
                            </React.Fragment>
                        ))}
                        {hiddenMapperCount > 0 && (
                            <>
                                {", "}
                                <Popover.Root>
                                    <Popover.Trigger asChild>
                                        <button
                                            className="inline-flex cursor-pointer font-semibold text-primary-500 hover:underline"
                                            type="button"
                                        >
                                            +{hiddenMapperCount} more
                                        </button>
                                    </Popover.Trigger>
                                    <Popover.Portal>
                                        <Popover.Content
                                            align="start"
                                            aria-label="Difficulty owners"
                                            className="z-70 flex max-h-72 w-56 flex-col gap-1 overflow-y-auto rounded-lg bg-white p-2 text-sm text-tertiary-900 shadow-xl outline-none dark:bg-tertiary-850 dark:text-white"
                                            collisionPadding={16}
                                            sideOffset={8}
                                        >
                                            {mappers.map((profile, index) => (
                                                <div
                                                    className="min-w-0 shrink-0 truncate rounded px-2 py-1 hover:bg-tertiary-100 dark:hover:bg-tertiary-700"
                                                    key={profile.user_id ?? profile.id ?? `${profile.username}-${index}`}
                                                >
                                                    <MapperLink profile={profile}/>
                                                </div>
                                            ))}
                                        </Popover.Content>
                                    </Popover.Portal>
                                </Popover.Root>
                            </>
                        )}
                    </div>
                </div>
            </div>

            <dl className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded bg-tertiary-100 p-2 text-sm dark:bg-tertiary-900 sm:w-auto sm:justify-center">
                <div><dt className="inline">Length</dt> <dd className="inline font-bold">{formatTime(beatmap.total_length)}</dd></div>
                <div><dt className="inline">BPM</dt> <dd className="inline font-bold">{beatmap.bpm ?? beatmapset.bpm}</dd></div>
                <div><dt className="inline">Max Combo</dt> <dd className="inline font-bold">{beatmap.max_combo != null ? `${beatmap.max_combo}x` : "-"}</dd></div>
            </dl>
        </div>
    );
};

export default BeatmapHeader;
