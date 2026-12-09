"use client";

import {useLayoutEffect, useRef} from "react";
import type {Rect, UndockPull} from "@/components/new/preview/preview-player-resize-handles";
import {cn} from "@/lib/utils";

const STATE_MOTION: KeyframeAnimationOptions = {duration: 160, easing: "cubic-bezier(0.2, 0, 0, 1)"};

const toKeyframe = ({left, top, width, height}: Rect): Keyframe => ({
    left: `${left}px`,
    top: `${top}px`,
    width: `${width}px`,
    height: `${height}px`,
});

const TARGET_LABEL: Record<string, string> = {
    right: "Dock right",
    bottom: "Dock bottom",
    full: "Fullscreen",
    undock: "Undock",
};

const TARGET_PILL_POSITION: Record<string, string> = {
    // Dragging the top edge upward docks into a right column; anchor the label on that top edge.
    right: "top-3 left-1/2 -translate-x-1/2",
    // Dragging the left edge leftward docks into a bottom strip; anchor the label on that left edge.
    bottom: "left-3 top-1/2 -translate-y-1/2",
    // Overshooting both top and left goes fullscreen; anchor at their top-left intersection.
    full: "left-3 top-3",
    undock: "left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2",
};

/**
 * Full-span edge strip shown while pulling a docked player inward before crossing the undock threshold.
 * Tracks the pointer directly and retracts smoothly back into the edge if released early.
 */
const UndockPullStrip = ({pull, snapped}: {pull: UndockPull | null; snapped: boolean}) => {
    const lastPullRef = useRef<UndockPull | null>(null);

    if (pull) {
        lastPullRef.current = pull;
    }

    const shown = pull ?? lastPullRef.current;

    if (!shown) {
        return null;
    }

    const active = Boolean(pull);
    const leftDepth = shown.left ?? 0;
    const topDepth = shown.top ?? 0;

    return (
        <>
            {topDepth > 0 && (
                <div
                    aria-hidden="true"
                    data-undock-bulge={active ? "top" : undefined}
                    className={cn(
                        "pointer-events-none fixed z-[41] hidden origin-top bg-primary-500/25 sm:block",
                        active
                            ? "opacity-100 scale-y-100"
                            : snapped
                                ? "opacity-0"
                                : "scale-y-0 opacity-0 transition-[opacity,transform] duration-150 ease-out motion-reduce:transition-none",
                    )}
                    style={{left: shown.rect.left, top: shown.rect.top, width: shown.rect.width, height: topDepth}}
                />
            )}
            {leftDepth > 0 && (
                <div
                    aria-hidden="true"
                    data-undock-bulge={active ? "left" : undefined}
                    className={cn(
                        "pointer-events-none fixed z-[41] hidden origin-left bg-primary-500/25 sm:block",
                        active
                            ? "opacity-100 scale-x-100"
                            : snapped
                                ? "opacity-0"
                                : "scale-x-0 opacity-0 transition-[opacity,transform] duration-150 ease-out motion-reduce:transition-none",
                    )}
                    // Start below the top strip when both are visible so the corner doesn't double-tint.
                    style={{
                        left: shown.rect.left,
                        top: shown.rect.top + topDepth,
                        width: leftDepth,
                        height: Math.max(0, shown.rect.height - topDepth),
                    }}
                />
            )}
        </>
    );
};

/**
 * Marks where a release would put the player. It appears at once and tracks the pointer directly within a state,
 * while smoothly morphing between dock states (bottom, right, fullscreen) without trailing normal drags.
 */
const PreviewPlayerDockHighlight = ({
    area,
    target,
    pull = null,
}: {
    area: Rect | null;
    target: string | null;
    pull?: UndockPull | null;
}) => {
    const boxRef = useRef<HTMLDivElement>(null);
    const pillRef = useRef<HTMLSpanElement>(null);
    const lastAreaRef = useRef<Rect | null>(null);
    const lastKindRef = useRef<string>("undock");
    const prevKindRef = useRef<string | null>(null);
    const prevRectRef = useRef<Rect | null>(null);
    const prevPillRef = useRef<{left: number; top: number} | null>(null);
    const boxAnimRef = useRef<Animation | null>(null);
    const morphFromRef = useRef<Rect | null>(null);
    const pillAnimRef = useRef<Animation | null>(null);

    if (area) {
        lastAreaRef.current = area;
        lastKindRef.current = target ?? "undock";
    }

    const shown = area ?? lastAreaRef.current;
    const activeKind = area ? target ?? "undock" : null;
    const kind = activeKind ?? lastKindRef.current;

    useLayoutEffect(() => {
        const box = boxRef.current;
        const pill = pillRef.current;

        if (!area || !activeKind || !box) {
            boxAnimRef.current?.cancel();
            pillAnimRef.current?.cancel();
            boxAnimRef.current = null;
            pillAnimRef.current = null;
            prevKindRef.current = null;
            prevRectRef.current = null;
            prevPillRef.current = null;
            return;
        }

        const prevKind = prevKindRef.current;
        const shouldMorph = prevKind !== null && prevKind !== activeKind
            && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        if (shouldMorph && prevRectRef.current) {
            // Capture the live mid-flight box if switching again before the previous morph finished.
            const liveBox = boxAnimRef.current?.playState === "running" ? box.getBoundingClientRect() : prevRectRef.current;
            const livePill = pill && pillAnimRef.current?.playState === "running"
                ? pill.getBoundingClientRect()
                : prevPillRef.current;

            boxAnimRef.current?.cancel();
            pillAnimRef.current?.cancel();

            // Measure the destination pill rect while `box` is at `area` (for the next transition's baseline).
            const toPill = pill?.getBoundingClientRect() ?? null;

            morphFromRef.current = {left: liveBox.left, top: liveBox.top, width: liveBox.width, height: liveBox.height};
            boxAnimRef.current = box.animate([toKeyframe(morphFromRef.current), toKeyframe(area)], STATE_MOTION);

            if (pill && livePill) {
                // With `box` now at t=0 (`liveBox`), offset the pill from where it sits at t=0 back to `livePill`.
                const startPill = pill.getBoundingClientRect();
                const dx = livePill.left - startPill.left;
                const dy = livePill.top - startPill.top;

                if (dx !== 0 || dy !== 0) {
                    pillAnimRef.current = pill.animate([
                        {transform: `translate(${dx}px, ${dy}px)`},
                        {transform: "none"},
                    ], STATE_MOTION);
                }
            }

            prevKindRef.current = activeKind;
            prevRectRef.current = area;
            if (toPill) {
                prevPillRef.current = {left: toPill.left, top: toPill.top};
            }
            return;
        }

        // A morph still in flight keeps heading for where the pointer is now, so it never trails and jumps at its end.
        if (boxAnimRef.current?.playState === "running" && morphFromRef.current && boxAnimRef.current.effect instanceof KeyframeEffect) {
            boxAnimRef.current.effect.setKeyframes([toKeyframe(morphFromRef.current), toKeyframe(area)]);
        }

        prevKindRef.current = activeKind;
        prevRectRef.current = area;
        if (pill) {
            const pillRect = pill.getBoundingClientRect();
            prevPillRef.current = {left: pillRect.left, top: pillRect.top};
        }
    }, [activeKind, area]);

    return (
        <>
            <UndockPullStrip pull={pull} snapped={Boolean(area)}/>
            {shown && (
                <div
                    ref={boxRef}
                    aria-hidden="true"
                    data-dock-highlight={activeKind ?? undefined}
                    className={cn(
                        "pointer-events-none fixed z-[41] hidden border-2 border-primary-500 bg-primary-500/25 sm:block",
                        kind === "undock" && "rounded-xl",
                        area ? "opacity-100" : "opacity-0 transition-opacity duration-150 motion-reduce:transition-none",
                    )}
                    style={shown}
                >
                    <span
                        ref={pillRef}
                        className={cn(
                            "absolute inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-primary-500/60 bg-tertiary-950/90 px-2.5 py-1 text-xs font-bold text-white shadow-md",
                            TARGET_PILL_POSITION[kind] ?? TARGET_PILL_POSITION.undock,
                        )}
                    >
                        <span className="size-1.5 rounded-full bg-primary-500"/>
                        {TARGET_LABEL[kind] ?? "Undock"}
                    </span>
                </div>
            )}
        </>
    );
};

export default PreviewPlayerDockHighlight;
