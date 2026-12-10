import {Fragment, type ReactNode} from "react";
import Link from "next/link";
import BeatmapsetDescription from "@/components/new/beatmapsets/details/beatmapset-description";
import BeatmapsetInfoCard from "@/components/new/beatmapsets/details/beatmapset-info-card";
import BeatmapsetTags from "@/components/new/beatmapsets/details/beatmapset-tags";
import BeatmapStatRow from "@/components/new/beatmapsets/stats/beatmap-stat-row";
import BeatmapSuccessRate from "@/components/new/beatmapsets/stats/beatmap-success-rate";
import {Tooltip, TooltipContent, TooltipTrigger} from "@/components/ui/tooltip";
import type {BeatmapSnapshot} from "@/types/beatmap";
import {getBeatmapsetStatusDate} from "@/utils/beatmapset-utils";
import {getUserProfilePath} from "@/utils/beatmap-utils";
import {beatmapsetSearchPaths} from "@/lib/search-url";
import {
    BeatmapsetSnapshotStatus,
    GameMode,
    type BeatmapsetSnapshot,
} from "@/types/beatmapset";

interface BeatmapsetOverviewProps {
    beatmap: BeatmapSnapshot;
    beatmapset: BeatmapsetSnapshot;
}

interface BeatmapDetailRowProps {
    children: ReactNode;
    label: string;
}

const ratingColors = [
    "#CC3333",
    "#CE3634",
    "#EB5744",
    "#FC7450",
    "#EE9055",
    "#DFAC5B",
    "#D0CA61",
    "#C2E767",
    "#B5FF6B",
    "#B5FF6B",
];

const dateFormatter = new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
    year: "numeric",
});
const voteCountFormatter = new Intl.NumberFormat("en");

const formatDate = (value?: string | null) => {
    if (!value) return "-";
    const parsed = new Date(value);
    return Number.isFinite(parsed.getTime()) ? dateFormatter.format(parsed) : "-";
};

const BeatmapDetailRow = ({children, label}: BeatmapDetailRowProps) => (
    <div className="flex items-start">
        <dt className="w-24 shrink-0 text-tertiary-600 dark:text-tertiary-400 sm:w-28">{label}</dt>
        <dd className="min-w-0 flex-1 font-semibold">{children}</dd>
    </div>
);

const BeatmapSourceLink = ({source}: { source?: string }) => source
    ? <Link className="text-primary-500 hover:underline" href={beatmapsetSearchPaths.source(source)}>{source}</Link>
    : "-";

const BeatmapPackLinks = ({packTags}: { packTags: string[] }) => (
    <>
        {packTags.map((tag, index) => (
            <Fragment key={tag}>
                <a
                    className="text-primary-500 hover:underline"
                    href={`https://osu.ppy.sh/beatmaps/packs/${encodeURIComponent(tag)}`}
                    rel="noreferrer"
                    target="_blank"
                >
                    {tag}
                </a>
                {index < packTags.length - 1 ? ", " : null}
            </Fragment>
        ))}
    </>
);

const NominatorLinks = ({profiles}: {
    profiles: BeatmapsetSnapshot["nominator_profiles"];
}) => (
    <>
        {profiles.map((profile, index) => {
            const userId = profile.user_id ?? profile.id;
            const username = profile.username ?? (userId ? `User ${userId}` : "Unknown user");

            return (
                <Fragment key={userId ?? index}>
                    {userId ? (
                        <Link
                            className="text-primary-500 hover:underline"
                            href={getUserProfilePath(userId)}
                            rel="noopener noreferrer"
                            target="_blank"
                        >
                            {username}
                        </Link>
                    ) : username}
                    {index < profiles.length - 1 ? ", " : null}
                </Fragment>
            );
        })}
    </>
);

const BeatmapDetails = ({beatmap, beatmapset}: {
    beatmap: BeatmapSnapshot;
    beatmapset: BeatmapsetSnapshot;
}) => (
    <dl aria-label="Beatmapset details" className="flex min-w-0 flex-col gap-1">
        <BeatmapDetailRow label="Source"><BeatmapSourceLink source={beatmapset.source}/></BeatmapDetailRow>
        <BeatmapDetailRow label="Genre">
            {beatmapset.genre?.name ? (
                <Link className="text-primary-500 hover:underline" href={beatmapsetSearchPaths.genre(beatmapset.genre.id)}>
                    {beatmapset.genre.name}
                </Link>
            ) : "-"}
        </BeatmapDetailRow>
        <BeatmapDetailRow label="Language">
            {beatmapset.language?.name ? (
                <Link className="text-primary-500 hover:underline" href={beatmapsetSearchPaths.language(beatmapset.language.id)}>
                    {beatmapset.language.name}
                </Link>
            ) : "-"}
        </BeatmapDetailRow>
        <BeatmapDetailRow label="Tags">
            <BeatmapsetTags getTagHref={beatmapsetSearchPaths.tag} label="Tags" language={beatmapset.language?.name} tags={beatmapset.tags}/>
        </BeatmapDetailRow>
        {beatmap.beatmap_tags.length > 0 && (
            <BeatmapDetailRow label="Beatmap Tags">
                <BeatmapsetTags label="Beatmap Tags" tags={beatmap.beatmap_tags.flatMap((tag) => tag.name)}/>
            </BeatmapDetailRow>
        )}
        {beatmapset.pack_tags.length > 0 && (
            <BeatmapDetailRow label="Packs">
                <BeatmapPackLinks packTags={beatmapset.pack_tags}/>
            </BeatmapDetailRow>
        )}
        {beatmapset.nominator_profiles.length > 0 && (
            <BeatmapDetailRow label="Nominators">
                <NominatorLinks profiles={beatmapset.nominator_profiles}/>
            </BeatmapDetailRow>
        )}
        <BeatmapDetailRow label="Submitted">{formatDate(beatmapset.submitted_date)}</BeatmapDetailRow>
        <BeatmapDetailRow label={getBeatmapsetStatusDate(beatmapset).label}>
            {formatDate(getBeatmapsetStatusDate(beatmapset).value)}
        </BeatmapDetailRow>
    </dl>
);

const objectStatsForBeatmap = (beatmap: BeatmapSnapshot) => {
    switch (beatmap.mode) {
        case GameMode.Taiko:
            return [
                {label: "Hit Count", max: 2000, value: beatmap.count_circles},
                {label: "Drum Roll Count", max: 1000, value: beatmap.count_sliders},
                {label: "Swell Count", max: 10, value: beatmap.count_spinners},
            ];
        case GameMode.Fruits:
            return [
                {label: "Fruit Count", max: 2000, value: beatmap.count_circles},
                {label: "Juice Stream Count", max: 1000, value: beatmap.count_sliders},
                {label: "Banana Shower Count", max: 10, value: beatmap.count_spinners},
            ];
        case GameMode.Mania:
            return [
                {label: "Note Count", max: 2000, value: beatmap.count_circles},
                {
                    label: "Hold Note Count",
                    max: 1000,
                    value: beatmap.count_sliders + beatmap.count_spinners,
                },
            ];
        default:
            return [
                {label: "Circle Count", max: 2000, value: beatmap.count_circles},
                {label: "Slider Count", max: 1000, value: beatmap.count_sliders},
                {label: "Spinner Count", max: 10, value: beatmap.count_spinners},
            ];
    }
};

const BeatmapStatistics = ({beatmap}: { beatmap: BeatmapSnapshot }) => (
    <div className="flex min-w-0 flex-col gap-1">
        {objectStatsForBeatmap(beatmap).map((stat) => (
            <BeatmapStatRow key={stat.label} precision={0} {...stat}/>
        ))}
        <div className="h-5"/>
        <BeatmapStatRow
            label={beatmap.mode === GameMode.Mania ? "Key Count" : "Circle Size"}
            max={10}
            precision={beatmap.mode === GameMode.Mania ? 0 : 1}
            value={beatmap.cs}
        />
        {beatmap.mode !== GameMode.Mania && (
            <BeatmapStatRow label="Approach Rate" max={10} precision={1} value={beatmap.ar}/>
        )}
        <BeatmapStatRow label="Accuracy" max={10} precision={1} value={beatmap.accuracy}/>
        <BeatmapStatRow label="HP Drain" max={10} precision={1} value={beatmap.drain}/>
    </div>
);

const RATING_BAR_BASE_HEIGHT = 4;
const RATING_BAR_GROWTH = 60;
const RATING_BAR_MIN_OPACITY = 0.1;

const BeatmapsetUserRating = ({rating, ratings, status}: {
    rating: number;
    ratings: number[];
    status: BeatmapsetSnapshotStatus;
}) => {
    const ratingBuckets = ratings.length > ratingColors.length
        ? ratings.slice(-ratingColors.length)
        : ratings;
    const hasRatings = ratingBuckets.some((value) => value > 0);
    const hasUserRating = rating > 0 || hasRatings;
    const supportsUserRatings = ["qualified", "ranked", "approved", "loved"]
        .includes(status.toLowerCase());

    if (!hasUserRating) {
        return (
            <div className="flex w-full flex-col gap-2">
                <div className="text-tertiary-600 dark:text-tertiary-400">User Rating</div>
                <BeatmapsetInfoCard title={supportsUserRatings ? "No ratings yet" : "Rating unavailable"}>
                    {supportsUserRatings
                        ? "No user ratings have been submitted for this beatmapset yet."
                        : "No user ratings for Pending, WIP, or Graveyard maps."
                    }
                </BeatmapsetInfoCard>
            </div>
        );
    }

    const max = Math.max(...ratingBuckets, 0);

    return (
        <div className="flex w-full flex-col items-center gap-2">
            <div className="flex w-full items-center justify-between">
                <div className="shrink-0 text-tertiary-600 dark:text-tertiary-400">User Rating</div>
                <div className="font-semibold">{rating.toFixed(2)}</div>
            </div>
            <div aria-label="User rating votes" className="flex h-16 w-full items-end gap-1" role="group">
                {ratingBuckets.map((value, index) => {
                    const growth = max > 0 ? value / max * RATING_BAR_GROWTH : 0;
                    // Below one pixel of growth the height can't show the count, so opacity does.
                    const opacity = growth >= 1
                        ? 1
                        : RATING_BAR_MIN_OPACITY + (1 - RATING_BAR_MIN_OPACITY) * growth;

                    return (
                        <Tooltip key={index}>
                            <TooltipTrigger asChild>
                                <div
                                    aria-label={`${index + 1} star rating: ${voteCountFormatter.format(value)} ${value === 1 ? "vote" : "votes"}`}
                                    className="block w-full rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
                                    role="img"
                                    style={{
                                        backgroundColor: ratingColors[index],
                                        height: RATING_BAR_BASE_HEIGHT + growth,
                                        minHeight: 2,
                                        opacity,
                                    }}
                                    tabIndex={0}
                                />
                            </TooltipTrigger>
                            <TooltipContent>
                                {index + 1}: {voteCountFormatter.format(value)} {value === 1 ? "vote" : "votes"}
                            </TooltipContent>
                        </Tooltip>
                    );
                })}
            </div>
        </div>
    );
};

const BeatmapsetOverview = ({beatmap, beatmapset}: BeatmapsetOverviewProps) => (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-3 xl:grid-rows-[max-content_minmax(25.375rem,1fr)]">
        <div className="grid min-w-0 grid-cols-1 gap-6 xl:col-span-2 xl:grid-cols-2">
            <BeatmapDetails beatmap={beatmap} beatmapset={beatmapset}/>
            <BeatmapStatistics beatmap={beatmap}/>
        </div>

        <div className="flex min-w-0 flex-col gap-6">
            <BeatmapSuccessRate passCount={beatmap.passcount} playCount={beatmap.playcount}/>
            <BeatmapsetUserRating
                rating={beatmapset.rating}
                ratings={beatmapset.ratings}
                status={beatmapset.status}
            />
        </div>

        <BeatmapsetDescription
            className="min-w-0 xl:col-span-3"
            html={beatmapset.description?.description}
        />
    </div>
);

export default BeatmapsetOverview;
