"use client";

import {useState} from "react";
import type {BeatmapSnapshot} from "@/types/beatmap";
import {formatTime} from "@/utils/time-utils";
import {
    getTimelineHoverRange,
    TIMELINE_HIGHLIGHT_COUNT,
    TimelineHoverHighlight,
    TimelineSegmentTooltip,
    type TimelineHoverRange,
} from "@/components/new/beatmapsets/difficulty/beatmap-timeline-hover";

interface BeatmapDifficultyTimelineProps {
    beatmap: BeatmapSnapshot;
}

interface ColorStop {
    color: string;
    percentage: number;
}

interface FailtimeRowProps {
    colors: ColorStop[];
    durationSeconds: number;
    heightClassName: string;
    hoverRange: TimelineHoverRange | null;
    isHovered: boolean;
    label: string;
    onHoverRangeChange: (range: TimelineHoverRange | null) => void;
    values: number[];
}

type TimelineTrack = "fails" | "retries";

const retryColors: ColorStop[] = [
    {percentage: 0.01, color: "#FFCC22"},
    {percentage: 0.2, color: "#F2B31A"},
    {percentage: 0.4, color: "#E69911"},
    {percentage: 0.8, color: "#D98009"},
    {percentage: 1, color: "#CC6600"},
];

const failColors: ColorStop[] = [
    {percentage: 0.01, color: "#FF6666"},
    {percentage: 0.2, color: "#E54D4D"},
    {percentage: 0.4, color: "#D74242"},
    {percentage: 0.8, color: "#CC3333"},
    {percentage: 1, color: "#A32929"},
];

const groupValues = (values: number[], colors: ColorStop[]) => {
    const max = Math.max(...values, 0);

    return values.reduce<Array<{
        active: boolean;
        entries: Array<{color: string; value: number}>;
        length: number;
    }>>((groups, value) => {
        const percentage = max > 0 ? value / max : 0;
        const color = colors.findLast(({percentage: threshold}) => percentage >= threshold)?.color
            ?? "transparent";
        const active = color !== "transparent";
        const previous = groups[groups.length - 1];

        if (previous?.active === active) {
            previous.length += 1;
            previous.entries.push({color, value});
        } else {
            groups.push({active, entries: [{color, value}], length: 1});
        }

        return groups;
    }, []);
};

const countFormatter = new Intl.NumberFormat("en");

/** What the graph shows, for screen readers: the total and where in the map most of it happens. */
const describeFailtimes = (label: string, values: number[], durationSeconds: number) => {
    const total = values.reduce((sum, value) => sum + value, 0);

    if (total === 0) {
        return `${label}: none recorded`;
    }

    const peakIndex = values.indexOf(Math.max(...values));
    // The time at the middle of the busiest segment, as the hover tooltip shows it.
    const peakTime = Math.round((peakIndex + 0.5) / TIMELINE_HIGHLIGHT_COUNT * durationSeconds);

    return `${label}: ${countFormatter.format(total)} in total, most at ${formatTime(peakTime)}`;
};

const FailtimeRow = ({
    colors,
    durationSeconds,
    heightClassName,
    hoverRange,
    isHovered,
    label,
    onHoverRangeChange,
    values,
}: FailtimeRowProps) => (
    <div className="flex flex-col items-stretch gap-1 sm:flex-row sm:items-center sm:gap-0">
        <div aria-hidden="true" className="w-auto shrink-0 text-tertiary-500 dark:text-tertiary-400 sm:w-28">{label}</div>
        <div className="relative w-full">
            <div
                aria-label={describeFailtimes(label, values, durationSeconds)}
                className={`relative flex w-full cursor-crosshair overflow-hidden rounded bg-tertiary-100 dark:bg-tertiary-900 ${heightClassName}`}
                role="img"
                onPointerLeave={() => onHoverRangeChange(null)}
                onPointerMove={(event) => onHoverRangeChange(
                    getTimelineHoverRange(event, TIMELINE_HIGHLIGHT_COUNT),
                )}
            >
                {groupValues(values, colors).map((group, index) => (
                    <div
                        className="flex h-full overflow-hidden rounded"
                        data-values={group.entries.map(({value}) => value).join(",")}
                        key={`${group.active}-${index}`}
                        style={{
                            flexBasis: 0,
                            flexGrow: group.length,
                        }}
                    >
                        {group.active && group.entries.map(({color}, entryIndex) => (
                            <div
                                className="h-full flex-1"
                                key={entryIndex}
                                style={{backgroundColor: color}}
                            />
                        ))}
                    </div>
                ))}
                <TimelineHoverHighlight range={hoverRange}/>
            </div>

            {isHovered && hoverRange && (
                <TimelineSegmentTooltip durationSeconds={durationSeconds} range={hoverRange}>
                    <div className="flex items-center justify-between gap-4">
                        <span>{label}</span>
                        <span className="font-semibold tabular-nums">
                            {values[hoverRange.index] ?? 0}
                        </span>
                    </div>
                </TimelineSegmentTooltip>
            )}
        </div>
    </div>
);

const BeatmapDifficultyTimeline = ({beatmap}: BeatmapDifficultyTimelineProps) => {
    const [hoverRange, setHoverRange] = useState<TimelineHoverRange | null>(null);
    const [hoveredTrack, setHoveredTrack] = useState<TimelineTrack | null>(null);
    const updateHover = (track: TimelineTrack, range: TimelineHoverRange | null) => {
        setHoverRange(range);
        setHoveredTrack(range ? track : null);
    };

    return (
        <div className="flex flex-col">
            <FailtimeRow
                colors={retryColors}
                durationSeconds={beatmap.total_length}
                heightClassName="h-8"
                hoverRange={hoverRange}
                isHovered={hoveredTrack === "retries"}
                label="Retries"
                onHoverRangeChange={(range) => updateHover("retries", range)}
                values={beatmap.failtimes?.exit ?? []}
            />
            <FailtimeRow
                colors={failColors}
                durationSeconds={beatmap.total_length}
                heightClassName="h-2"
                hoverRange={hoverRange}
                isHovered={hoveredTrack === "fails"}
                label="Fails"
                onHoverRangeChange={(range) => updateHover("fails", range)}
                values={beatmap.failtimes?.fail ?? []}
            />
        </div>
    );
};

export default BeatmapDifficultyTimeline;
