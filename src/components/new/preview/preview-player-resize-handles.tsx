"use client";

import {useRef, type KeyboardEvent, type PointerEvent, type RefObject} from "react";
import type {PlayerDock, PlayerSize} from "@/lib/preferences";
import {cn} from "@/lib/utils";

/** Narrowest a phone-sized page still fits in. */
const MIN_WIDTH = 360;
/** Smallest canvas height; the title overlay and the controls need this much room. */
const MIN_HEIGHT = 240;
const MARGIN = 16;
const SIDEBAR_WIDTH = 256;
/** The page beside or above the player always keeps this much room: a phone's width, and enough height to still read. */
const PAGE_RESERVE_X = 360;
const PAGE_RESERVE_Y = 320;
const KEY_STEP = 20;

type Axis = "width" | "height" | "both";

export interface Rect {
    left: number;
    top: number;
    width: number;
    height: number;
}

/** What a release would do: the highlighted dock area, or `null` to stay a free-floating player. */
export interface ResizePreview {
    /** Free size while dragging a floating player. */
    size?: PlayerSize;
    /** Thickness while dragging a docked player. */
    dockSize?: number;
    target: PlayerDock["edge"] | "full" | null;
    highlight: Rect | null;
}

export type ResizeResult =
    | {type: "size"; size: PlayerSize | null}
    | {type: "dock"; dock: PlayerDock | null}
    | {type: "expand"}
    /** Back to a floating player of this size. */
    | {type: "undock"; size: PlayerSize};

interface Drag {
    axis: Axis;
    x: number;
    y: number;
    start: PlayerSize;
    latest: ResizePreview | null;
    result: ResizeResult | null;
}

interface ResizeHandlesProps {
    asideRef: RefObject<HTMLElement | null>;
    viewportRef: RefObject<HTMLDivElement | null>;
    dock: PlayerDock | null;
    onPreview: (preview: ResizePreview | null) => void;
    /** A `null` size restores the default layout, a `null` dock undocks. */
    onCommit: (result: ResizeResult) => void;
}

/** The area the fullscreen player fills: right of the sidebar, below the topbar and any secondary navigation (page tabs). */
const getPageBounds = (): Rect => {
    const styles = getComputedStyle(document.documentElement);
    const topbar = parseFloat(styles.getPropertyValue("--topbar-height")) || (window.innerWidth >= 640 ? 112 : 88);
    // Only set while a page has tabs.
    const top = topbar + (parseFloat(styles.getPropertyValue("--page-tabs-height")) || 0);
    const left = window.innerWidth >= 768 ? SIDEBAR_WIDTH : 0;

    // Breakpoints count the scrollbar, but the fixed player and its caps stop at it.
    return {left, top, width: document.documentElement.clientWidth - left, height: window.innerHeight - top};
};

const fit = (value: number, min: number, max: number) => Math.round(Math.max(min, Math.min(value, max)));

/**
 * Handles on the player's free edges. A floating player is anchored bottom right, so they grow it up and left, and
 * growing it past its largest size docks it. A docked player gets a handle on its inner edge for its thickness and
 * one on the edge it spans, which undocks it.
 */
const PreviewPlayerResizeHandles = ({asideRef, viewportRef, dock, onPreview, onCommit}: ResizeHandlesProps) => {
    const dragRef = useRef<Drag | null>(null);

    const measure = (): PlayerSize | null => (
        asideRef.current && viewportRef.current
            ? {width: asideRef.current.offsetWidth, height: viewportRef.current.offsetHeight}
            : null
    );

    // Everything but the canvas: the controls and any audio error banner.
    const chrome = () => (asideRef.current?.offsetHeight ?? 0) - (viewportRef.current?.offsetHeight ?? 0);

    /** Largest free size: the page keeps its phone-sized area. The minimum wins on screens too small for both. */
    const freeLimits = (): PlayerSize => {
        const page = getPageBounds();

        return {
            width: Math.max(MIN_WIDTH, page.width - MARGIN - PAGE_RESERVE_X),
            height: Math.max(MIN_HEIGHT, page.height - MARGIN - PAGE_RESERVE_Y - chrome()),
        };
    };

    const clampFree = ({width, height}: PlayerSize): PlayerSize => {
        const max = freeLimits();

        return {width: fit(width, MIN_WIDTH, max.width), height: fit(height, MIN_HEIGHT, max.height)};
    };

    const clampDock = (edge: PlayerDock["edge"], size: number): number => {
        const page = getPageBounds();

        return edge === "bottom"
            ? fit(size, MIN_HEIGHT, page.height - chrome() - PAGE_RESERVE_Y)
            : fit(size, MIN_WIDTH, page.width - PAGE_RESERVE_X);
    };

    /** The area a release would dock into, as thick as the player currently is. The saved free size is not overwritten. */
    const dockArea = (edge: PlayerDock["edge"], current: PlayerSize): {area: Rect; dock: PlayerDock} => {
        const page = getPageBounds();
        const size = clampDock(edge, edge === "bottom" ? current.height : current.width);

        // The player floats at the bottom right: it docks as a full-width strip along the bottom or a full-height column on the right.
        return edge === "bottom"
            ? {area: {...page, top: page.top + page.height - (size + chrome()), height: size + chrome()}, dock: {edge, size}}
            : {area: {...page, left: page.left + page.width - size, width: size}, dock: {edge, size}};
    };

    const startDrag = (axis: Axis) => (event: PointerEvent<HTMLElement>) => {
        const start = measure();

        if (event.button !== 0 || !start) {
            return;
        }

        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        dragRef.current = {axis, x: event.clientX, y: event.clientY, start, latest: null, result: null};
    };

    const moveFloating = (drag: Drag, event: PointerEvent) => {
        const dx = drag.axis === "height" ? 0 : drag.x - event.clientX;
        const dy = drag.axis === "width" ? 0 : drag.y - event.clientY;

        // A click without movement must not pin the default layout to fixed pixels.
        if (!drag.latest && dx === 0 && dy === 0) {
            return;
        }

        const page = getPageBounds();
        const max = freeLimits();
        // The player has a largest size; dragging on past it docks instead, so it becomes as big as the page allows along that axis.
        // Each edge handle only moves along its own axis; the corner handle can overshoot both, which goes fullscreen.
        // Too wide makes it full width, so it docks along the bottom; too tall makes it full height, on the right.
        // Only growing docks: the default layout can start out larger than this limit, and shrinking it must not dock.
        const tooWide = dx > 0 && drag.start.width + dx > max.width;
        const tooTall = dy > 0 && drag.start.height + dy > max.height;
        const target = tooWide && tooTall ? "full" : tooTall ? "right" : tooWide ? "bottom" : null;
        const size = clampFree({width: drag.start.width + dx, height: drag.start.height + dy});

        if (target === "full") {
            drag.latest = {size, target, highlight: page};
            drag.result = {type: "expand"};
        } else if (target) {
            // The dock is as thick as the size dragged to: with the corner handle the other axis may have changed too.
            const {area, dock: nextDock} = dockArea(target, size);

            drag.latest = {size, target, highlight: area};
            drag.result = {type: "dock", dock: nextDock};
        } else {
            drag.latest = {size, target, highlight: null};
            drag.result = {type: "size", size};
        }
        onPreview(drag.latest);
    };

    /** Where a floating player of this size lands: the bottom right corner. */
    const floatingArea = ({width, height}: PlayerSize): Rect => ({
        left: document.documentElement.clientWidth - MARGIN - width,
        top: window.innerHeight - MARGIN - height - chrome(),
        width,
        height: height + chrome(),
    });

    const moveDocked = (drag: Drag, event: PointerEvent, edge: PlayerDock["edge"]) => {
        if (drag.axis === (edge === "bottom" ? "height" : "width")) {
            // The thickness handle sits on the inner edge (top of a bottom dock, left of a right one), so dragging it away from the page edge grows the player.
            const delta = edge === "bottom" ? drag.y - event.clientY : drag.x - event.clientX;
            const start = edge === "bottom" ? drag.start.height : drag.start.width;
            const size = clampDock(edge, start + delta);

            drag.latest = {dockSize: size, target: null, highlight: null};
            drag.result = {type: "dock", dock: {edge, size}};
        } else {
            // The other handle sits on the edge the player spans (left of a bottom strip, top of a right column). Pulling it
            // inward undocks, the reverse of docking: the player floats again, at most its largest size, then follows the pointer.
            const inward = edge === "bottom" ? event.clientX - drag.x : event.clientY - drag.y;

            if (inward > 0) {
                const floating = edge === "bottom"
                    ? clampFree({width: drag.start.width - inward, height: drag.start.height})
                    : clampFree({width: drag.start.width, height: drag.start.height - inward});

                drag.latest = {size: floating, target: null, highlight: floatingArea(floating)};
                drag.result = {type: "undock", size: floating};
            } else {
                drag.latest = {target: null, highlight: null};
                drag.result = null;
            }
        }
        onPreview(drag.latest);
    };

    const moveDrag = (event: PointerEvent) => {
        const drag = dragRef.current;

        if (drag) {
            if (dock) {
                moveDocked(drag, event, dock.edge);
            } else {
                moveFloating(drag, event);
            }
        }
    };

    const endDrag = () => {
        const result = dragRef.current?.result;
        dragRef.current = null;

        if (result) {
            onCommit(result);
        }
        onPreview(null);
    };

    // A cancelled gesture must not dock or resize anything.
    const cancelDrag = () => {
        dragRef.current = null;
        onPreview(null);
    };

    const handleKey = (event: KeyboardEvent) => {
        if (event.key === "Delete" || event.key === "Backspace") {
            event.preventDefault();
            onCommit(dock ? {type: "dock", dock: null} : {type: "size", size: null});
            return;
        }

        const step = KEY_STEP * (event.shiftKey ? 4 : 1);
        const current = measure();

        if (dock) {
            // The inner edge grows away from the page edge the player sits on.
            const grow = dock.edge === "bottom"
                ? {ArrowUp: step, ArrowDown: -step}[event.key]
                : {ArrowLeft: step, ArrowRight: -step}[event.key];

            if (grow && current) {
                event.preventDefault();
                onCommit({
                    type: "dock",
                    dock: {edge: dock.edge, size: clampDock(dock.edge, (dock.edge === "bottom" ? current.height : current.width) + grow)},
                });
            }
            return;
        }

        const delta = {
            ArrowLeft: [step, 0],
            ArrowRight: [-step, 0],
            ArrowUp: [0, step],
            ArrowDown: [0, -step],
        }[event.key];

        if (delta && current) {
            event.preventDefault();
            onCommit({type: "size", size: clampFree({width: current.width + delta[0], height: current.height + delta[1]})});
        }
    };

    const dragProps = (axis: Axis) => ({
        onPointerDown: startDrag(axis),
        onPointerMove: moveDrag,
        onPointerUp: endDrag,
        onPointerCancel: cancelDrag,
        // Fires after every release too, when the drag is already over; it only matters when the release never arrives.
        onLostPointerCapture: cancelDrag,
        onDoubleClick: () => onCommit(dock ? {type: "dock", dock: null} : {type: "size", size: null}),
    });
    const handleStyles = "absolute z-30 hidden touch-none sm:block";

    if (dock) {
        const label = dock.edge === "bottom" ? "Resize docked player. Use the up and down arrow keys; press Delete to undock." : "Resize docked player. Use the left and right arrow keys; press Delete to undock.";

        return (
            <>
                <button
                    type="button"
                    aria-label={label}
                    title="Drag to resize, double-click to undock"
                    onKeyDown={handleKey}
                    {...dragProps(dock.edge === "bottom" ? "height" : "width")}
                    className={cn(
                        handleStyles,
                        "bg-transparent hover:bg-primary-500/60 focus-visible:bg-primary-500/60 focus-visible:outline-none",
                        dock.edge === "bottom"
                            ? "inset-x-0 top-0 h-1.5 cursor-ns-resize"
                            : "inset-y-0 left-0 w-1.5 cursor-ew-resize",
                    )}
                />
                {/* The edge along the page: pulling it inward makes the player float again. */}
                <div
                    aria-hidden="true"
                    title="Drag to undock"
                    {...dragProps(dock.edge === "bottom" ? "width" : "height")}
                    className={cn(
                        handleStyles,
                        "hover:bg-primary-500/60",
                        dock.edge === "bottom"
                            ? "inset-y-0 left-0 w-1.5 cursor-ew-resize"
                            : "inset-x-0 top-0 h-1.5 cursor-ns-resize",
                    )}
                />
            </>
        );
    }

    return (
        <>
            <div aria-hidden="true" {...dragProps("width")}
                 className={cn(handleStyles, "inset-y-0 left-0 w-1.5 cursor-ew-resize hover:bg-primary-500/60")}/>
            <div aria-hidden="true" {...dragProps("height")}
                 className={cn(handleStyles, "inset-x-0 top-0 h-1.5 cursor-ns-resize hover:bg-primary-500/60")}/>
            <button
                type="button"
                aria-label="Resize preview player. Use the arrow keys; press Delete to reset."
                title="Drag to resize, double-click to reset. Drag past the largest size to dock: up for a column on the right, left for a strip along the bottom."
                onKeyDown={handleKey}
                {...dragProps("both")}
                className={cn(handleStyles, "left-0 top-0 size-5 cursor-nwse-resize rounded-tl-xl text-white/80 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500")}
            >
                {/* Traces the player's own rounded corner. */}
                <span aria-hidden="true" className="absolute inset-0 rounded-tl-[inherit] border-l-[3px] border-t-[3px] border-current"/>
            </button>
        </>
    );
};

export default PreviewPlayerResizeHandles;
