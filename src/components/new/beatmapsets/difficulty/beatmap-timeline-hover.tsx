import type {CSSProperties, PointerEvent, ReactNode} from "react";
import {tooltipContentClassName} from "@/components/ui/tooltip";
import {cn} from "@/lib/utils";
import {formatTime} from "@/utils/time-utils";

export interface TimelineHoverRange {
    end: number;
    index: number;
    segmentCount: number;
    start: number;
}

export const TIMELINE_HIGHLIGHT_COUNT = 100;

export const getTimelineHoverRange = (
    event: PointerEvent<HTMLElement>,
    segmentCount: number,
): TimelineHoverRange => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const progress = Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width));
    const index = Math.min(segmentCount - 1, Math.floor(progress * segmentCount));

    return {
        start: index / segmentCount,
        end: (index + 1) / segmentCount,
        index,
        segmentCount,
    };
};

export const TimelineHoverHighlight = ({range}: {range: TimelineHoverRange | null}) => {
    if (!range) {
        return null;
    }

    return (
        <div
            className="pointer-events-none absolute inset-y-0 z-10 min-w-px bg-primary-500/20 ring-1 ring-inset ring-primary-500/40 transition-[left,width] duration-75 ease-out"
            style={{
                left: `${range.start * 100}%`,
                width: `${(range.end - range.start) * 100}%`,
            }}
        />
    );
};

interface TimelineSegmentTooltipProps {
    children: ReactNode;
    durationSeconds: number;
    range: TimelineHoverRange;
}

export const TimelineSegmentTooltip = ({
    children,
    durationSeconds,
    range,
}: TimelineSegmentTooltipProps) => {
    const center = (range.start + range.end) / 2;
    const positionStyle: CSSProperties = center < 0.08
        ? {left: 0}
        : center > 0.92
            ? {right: 0}
            : {left: `${center * 100}%`, transform: "translateX(-50%)"};
    const timestamp = Math.round(center * durationSeconds);

    return (
        <div
            className={cn(
                tooltipContentClassName,
                "pointer-events-none absolute bottom-[calc(100%+0.5rem)] min-w-28 max-w-none whitespace-nowrap text-left",
            )}
            style={positionStyle}
        >
            <div className="mb-1 font-semibold tabular-nums">{formatTime(timestamp)}</div>
            {children}
        </div>
    );
};
