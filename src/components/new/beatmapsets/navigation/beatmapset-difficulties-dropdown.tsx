"use client";

import {FC} from "react";
import Link from "next/link";
import {DropdownMenu} from "radix-ui";
import {MdCheck, MdChevronRight} from "react-icons/md";
import {BeatmapSnapshot} from "@/types/beatmap";
import {GameMode} from "@/types/beatmapset";
import RulesetIcon from "@/components/new/icons/rulesets";
import {Tooltip, TooltipContent, TooltipTrigger} from "@/components/ui/tooltip";
import {ColorUtils} from "@/utils/color-utils";
import {cn} from "@/lib/utils";
import {getBeatmapPath} from "@/utils/beatmap-utils";

interface BeatmapsetDifficultiesDropdownProps {
    beatmapsetId: number;
    beatmaps: BeatmapSnapshot[];
    activeBeatmapId?: number;
    activeSnapshotNumber?: number;
    histories: Record<number, BeatmapSnapshot[]>;
    onSelectBeatmap?: (beatmap: BeatmapSnapshot) => void;
}

const snapshotDateFormatter = new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
    year: "numeric",
});

const snapshotTimestamp = (snapshot: BeatmapSnapshot) => {
    const timestamp = new Date(snapshot.snapshot_date).getTime();
    return Number.isFinite(timestamp) ? timestamp : snapshot.snapshot_number;
};

const snapshotLabel = (snapshot: BeatmapSnapshot, isLatest: boolean) => {
    if (isLatest) {
        return "Latest";
    }

    const date = new Date(snapshot.snapshot_date);
    return Number.isNaN(date.getTime())
        ? `Snapshot ${snapshot.snapshot_number}`
        : snapshotDateFormatter.format(date);
};

const DifficultyBadge = ({beatmap}: {beatmap: BeatmapSnapshot}) => (
    <span
        className="shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap select-none"
        style={{
            backgroundColor: ColorUtils.forStarRating(beatmap.difficulty_rating),
            color: ColorUtils.forStarRatingText(beatmap.difficulty_rating),
        }}
    >
        ★ {beatmap.difficulty_rating.toFixed(2)}
    </span>
);

const difficultyItemClassName = cn(
    "relative flex min-h-8 cursor-pointer select-none items-center gap-2 rounded px-2 outline-none transition-colors",
    "hover:bg-tertiary-100 focus:bg-tertiary-100 data-highlighted:bg-tertiary-100 data-[state=open]:bg-tertiary-100 dark:hover:bg-tertiary-700 dark:focus:bg-tertiary-700 dark:data-highlighted:bg-tertiary-700 dark:data-[state=open]:bg-tertiary-700",
);

export const BeatmapsetDifficultiesDropdown: FC<BeatmapsetDifficultiesDropdownProps> = ({
    beatmapsetId,
    beatmaps,
    activeBeatmapId,
    activeSnapshotNumber,
    histories,
    onSelectBeatmap,
}) => {
    const sortedBeatmaps = [...beatmaps].sort(
        (a, b) => a.difficulty_rating - b.difficulty_rating
    );

    const selectBeatmap = (event: React.MouseEvent<HTMLAnchorElement>, beatmap: BeatmapSnapshot) => {
        if (onSelectBeatmap && !event.ctrlKey && !event.metaKey && !event.shiftKey && event.button === 0) {
            event.preventDefault();
            onSelectBeatmap(beatmap);
        }
    };

    return (
        <DropdownMenu.Root>
            <Tooltip>
                <TooltipTrigger asChild>
                    <DropdownMenu.Trigger asChild>
                        <button
                            type="button"
                            aria-label="All difficulties"
                            className="group relative grid shrink-0 cursor-pointer grid-cols-2 grid-rows-2 gap-0.5 rounded pb-1 pr-2 text-xs text-tertiary-600 outline-none transition-colors hover:text-black data-[state=open]:text-primary-500 dark:hover:text-white"
                        >
                            <RulesetIcon ruleset={GameMode.Osu} />
                            <RulesetIcon ruleset={GameMode.Taiko} />
                            <RulesetIcon ruleset={GameMode.Mania} />
                            <RulesetIcon ruleset={GameMode.Fruits} />
                            <span
                                aria-hidden="true"
                                className="absolute inset-x-0.5 -bottom-0.75 h-1.25 origin-center scale-x-0 rounded-full bg-primary-500 transition-transform duration-300 ease-in-out group-data-[state=open]:scale-x-100"
                            />
                        </button>
                    </DropdownMenu.Trigger>
                </TooltipTrigger>
                <TooltipContent>All difficulties</TooltipContent>
            </Tooltip>

            <DropdownMenu.Portal>
                <DropdownMenu.Content
                    sideOffset={4}
                    align="start"
                    collisionPadding={8}
                    className="z-70 max-h-72 min-w-56 overflow-y-auto rounded-lg bg-white dark:bg-tertiary-850 p-1 text-tertiary-900 dark:text-white shadow-xl outline-none"
                >
                    {sortedBeatmaps.map((beatmap) => {
                        const beatmapId = beatmap.beatmap_id ?? beatmap.id;
                        const isActive =
                            activeBeatmapId !== undefined &&
                            activeBeatmapId === beatmapId;
                        const history = histories[beatmapId] ?? [];
                        const hasCurrentSnapshot = history.some((snapshot) => (
                            snapshot.snapshot_number === beatmap.snapshot_number
                        ));
                        const snapshots = [
                            ...history.map((snapshot) => (
                                snapshot.snapshot_number === beatmap.snapshot_number
                                    ? {...beatmap, ...snapshot}
                                    : snapshot
                            )),
                            ...(!hasCurrentSnapshot ? [beatmap] : []),
                        ]
                            .sort((a, b) => snapshotTimestamp(b) - snapshotTimestamp(a));
                        const row = (
                            <>
                                <span className="shrink-0 text-sm text-tertiary-600 dark:text-tertiary-400">
                                    <RulesetIcon ruleset={beatmap.mode as GameMode}/>
                                </span>
                                <DifficultyBadge beatmap={beatmap}/>
                                <span className="min-w-0 flex-1 truncate font-semibold text-tertiary-900 dark:text-white">
                                    {beatmap.version}
                                </span>
                            </>
                        );

                        if (snapshots.length > 1) {
                            return (
                                <DropdownMenu.Sub key={beatmapId}>
                                    <DropdownMenu.SubTrigger
                                        className={cn(difficultyItemClassName, isActive && "bg-tertiary-100 dark:bg-tertiary-700")}
                                    >
                                        {row}
                                        <MdChevronRight className="size-4 shrink-0 text-tertiary-600"/>
                                    </DropdownMenu.SubTrigger>
                                    <DropdownMenu.Portal>
                                        <DropdownMenu.SubContent
                                            alignOffset={-4}
                                            collisionPadding={8}
                                            sideOffset={4}
                                            className="z-70 max-h-72 min-w-60 overflow-y-auto rounded-lg bg-white p-1 text-tertiary-900 shadow-xl outline-none dark:bg-tertiary-850 dark:text-white"
                                        >
                                            {snapshots.map((snapshot, index) => {
                                                const isActiveSnapshot = isActive
                                                    && activeSnapshotNumber === snapshot.snapshot_number;

                                                return (
                                                    <DropdownMenu.Item asChild key={snapshot.snapshot_number}>
                                                        <Link
                                                            className={cn(
                                                                difficultyItemClassName,
                                                                isActiveSnapshot && "bg-tertiary-100 pr-7 dark:bg-tertiary-700",
                                                            )}
                                                            href={getBeatmapPath(snapshot, beatmapsetId)}
                                                            onClick={(event) => selectBeatmap(event, snapshot)}
                                                        >
                                                            <DifficultyBadge beatmap={snapshot}/>
                                                            <span className="min-w-0 flex-1 truncate font-semibold">
                                                                {snapshotLabel(snapshot, index === 0)}
                                                            </span>
                                                            {isActiveSnapshot && (
                                                                <MdCheck className="absolute right-2 size-3" aria-hidden="true"/>
                                                            )}
                                                        </Link>
                                                    </DropdownMenu.Item>
                                                );
                                            })}
                                        </DropdownMenu.SubContent>
                                    </DropdownMenu.Portal>
                                </DropdownMenu.Sub>
                            );
                        }

                        return (
                            <DropdownMenu.Item asChild key={beatmapId}>
                                <Link
                                    href={getBeatmapPath(beatmap, beatmapsetId)}
                                    onClick={(event) => selectBeatmap(event, beatmap)}
                                    className={cn(
                                        difficultyItemClassName,
                                        isActive && "bg-tertiary-100 dark:bg-tertiary-700 pr-7"
                                    )}
                                >
                                    {row}
                                    {isActive && (
                                        <span className="absolute right-2 flex items-center">
                                            <MdCheck className="size-3" aria-hidden="true" />
                                        </span>
                                    )}
                                </Link>
                            </DropdownMenu.Item>
                        );
                    })}
                </DropdownMenu.Content>
            </DropdownMenu.Portal>
        </DropdownMenu.Root>
    );
};

export default BeatmapsetDifficultiesDropdown;
