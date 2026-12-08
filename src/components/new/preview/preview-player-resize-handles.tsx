"use client";

import {useEffect, useRef, type KeyboardEvent, type PointerEvent, type RefObject} from "react";
import type {PlayerDock, PlayerSize} from "@/lib/preferences";
import {cn} from "@/lib/utils";

/** Narrowest a phone-sized page still fits in. */
const MIN_WIDTH = 360;
/** Smallest canvas height; the title overlay and the controls need this much room. */
const MIN_HEIGHT = 240;
const MARGIN = 16;
const SIDEBAR_WIDTH = 256;
/** The page beside or above the player always keeps at least a phone-sized area, scaling proportionally on large screens. */
const PAGE_RESERVE_X = 360;
const PAGE_RESERVE_Y = 320;
const PAGE_RESERVE_RATIO_X = 0.3;
const PAGE_RESERVE_RATIO_Y = 0.35;
/** The player's controls on one row, as the CSS caps count them (4.25rem). */
const CONTROLS_HEIGHT = 68;
/** Inward pull distance along a docked player's spanned edge before it detaches into a floating preview. */
const UNDOCK_THRESHOLD = 36;
const KEY_STEP = 20;

type Axis = "width" | "height" | "both";

export interface Rect {
    left: number;
    top: number;
    width: number;
    height: number;
}

/** Inward pull preview along a docked or fullscreen player's edge(s) before crossing the threshold. */
export interface UndockPull {
    /** Inward pull distance from the left edge (px). */
    left?: number;
    /** Inward pull distance from the top edge (px). */
    top?: number;
    /** Player bounding box so the pull strip(s) sit flush on the edge(s). */
    rect: Rect;
}

/** What a release would do: the highlighted dock area, or `null` to stay a free-floating player. */
export interface ResizePreview {
    /** Free size while dragging a floating player. */
    size?: PlayerSize;
    /** Thickness while dragging a docked player. */
    dockSize?: number;
    target: PlayerDock["edge"] | "full" | null;
    highlight: Rect | null;
    /** Strip along the pulled edge(s) before the pull is deep enough to detach. */
    pull?: UndockPull | null;
}

export type ResizeResult =
    | {type: "size"; size: PlayerSize | null}
    | {type: "dock"; dock: PlayerDock | null}
    | {type: "expand"}
    | {type: "restore"}
    /** Back to a floating player of this size. */
    | {type: "undock"; size: PlayerSize};

interface Drag {
    axis: Axis;
    pointerId: number;
    element: HTMLElement;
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
    /** The docks the window has room for; a fullscreen player only offers the edges that lead to one. */
    dockRoom: Record<PlayerDock["edge"], boolean>;
    expanded: boolean;
    onPreview: (preview: ResizePreview | null) => void;
    /** A `null` size restores the default layout, a `null` dock undocks. */
    onCommit: (result: ResizeResult) => void;
}

/**
 * The viewport's width up to its scrollbar. A fullscreen player hides the scrollbar and pads the root by its width
 * instead; leaving fullscreen brings it back, so previews of where the player will land leave that room out.
 */
const layoutWidth = () => {
    const root = document.documentElement;

    return root.clientWidth - (parseFloat(root.style.paddingRight) || 0);
};

/** The area the fullscreen player fills: right of the sidebar, below the topbar and any secondary navigation (page tabs). */
const getPageBounds = (): Rect => {
    const styles = getComputedStyle(document.documentElement);
    const topbar = parseFloat(styles.getPropertyValue("--topbar-height")) || (window.innerWidth >= 640 ? 112 : 88);
    // Only set while a page has tabs.
    const top = topbar + (parseFloat(styles.getPropertyValue("--page-tabs-height")) || 0);
    const left = window.innerWidth >= 768 ? SIDEBAR_WIDTH : 0;

    // Breakpoints count the scrollbar, but the fixed player and its caps stop at it.
    return {left, top, width: layoutWidth() - left, height: window.innerHeight - top};
};

const fit = (value: number, min: number, max: number) => Math.round(Math.max(min, Math.min(value, max)));

/** The page's share beside a right dock and above a bottom one. */
const pageReserve = (page: Pick<Rect, "width" | "height">) => ({
    x: Math.max(PAGE_RESERVE_X, page.width * PAGE_RESERVE_RATIO_X),
    y: Math.max(PAGE_RESERVE_Y, page.height * PAGE_RESERVE_RATIO_Y),
});

/**
 * Whether the window has room for a dock: the player's smallest size and the page's reserve both have to fit.
 * Smaller windows, and anything below `sm`, only float or go fullscreen. The answer must not change with the layout
 * it decides, so the controls count at their one-row height and the width includes the scrollbar, which a dock can
 * bring in or take away.
 */
export const canDock = (edge: PlayerDock["edge"]): boolean => {
    const page = getPageBounds();
    const width = window.innerWidth - page.left;
    const reserve = pageReserve({width, height: page.height});

    return window.innerWidth >= 640 && (edge === "bottom"
        ? page.height - CONTROLS_HEIGHT - reserve.y >= MIN_HEIGHT
        : width - reserve.x >= MIN_WIDTH);
};

/**
 * Handles on the player's free edges. A floating player is anchored bottom right, so they grow it up and left, and
 * growing it past the page's edge docks it. A docked player gets a handle on its inner edge for its thickness, which
 * goes fullscreen when pushed past its largest size, and one on the edge it spans, which undocks it. A fullscreen
 * player keeps all three: pulling an edge inward docks it, pulling the corner makes it float.
 */
const PreviewPlayerResizeHandles = ({asideRef, viewportRef, dock, dockRoom, expanded, onPreview, onCommit}: ResizeHandlesProps) => {
    const dragRef = useRef<Drag | null>(null);
    const onPreviewRef = useRef(onPreview);

    useEffect(() => {
        onPreviewRef.current = onPreview;
    }, [onPreview]);

    // Escape cancels an active drag without committing a resize or dock change.
    useEffect(() => {
        const handleEscape = (event: globalThis.KeyboardEvent) => {
            const drag = dragRef.current;

            if (event.key !== "Escape" || !drag) {
                return;
            }

            event.preventDefault();
            dragRef.current = null;
            if (drag.element.hasPointerCapture(drag.pointerId)) {
                drag.element.releasePointerCapture(drag.pointerId);
            }
            onPreviewRef.current(null);
        };

        window.addEventListener("keydown", handleEscape);
        return () => window.removeEventListener("keydown", handleEscape);
    }, []);

    const measure = (): PlayerSize | null => (
        asideRef.current && viewportRef.current
            ? {width: asideRef.current.offsetWidth, height: viewportRef.current.offsetHeight}
            : null
    );

    // Everything but the canvas: the controls and any audio error banner.
    const chrome = () => (asideRef.current?.offsetHeight ?? 0) - (viewportRef.current?.offsetHeight ?? 0);

    /** Largest free size: fills the page container up to its outer margin; only docked layouts reserve page space. */
    const freeLimits = (): PlayerSize => {
        const page = getPageBounds();

        return {
            width: Math.max(MIN_WIDTH, page.width - MARGIN * 2),
            height: Math.max(0, page.height - MARGIN * 2 - chrome()),
        };
    };

    const clampFree = ({width, height}: PlayerSize): PlayerSize => {
        const max = freeLimits();

        // The bars above the page are never covered: on a short window that outranks the canvas's smallest height.
        return {width: fit(width, MIN_WIDTH, max.width), height: fit(height, Math.min(MIN_HEIGHT, max.height), max.height)};
    };

    const dockLimit = (edge: PlayerDock["edge"]): number => {
        const page = getPageBounds();
        const reserve = pageReserve(page);

        return edge === "bottom"
            ? Math.max(MIN_HEIGHT, page.height - chrome() - reserve.y)
            : Math.max(MIN_WIDTH, page.width - reserve.x);
    };

    const clampDock = (edge: PlayerDock["edge"], size: number): number => (
        fit(size, edge === "bottom" ? MIN_HEIGHT : MIN_WIDTH, dockLimit(edge))
    );

    /** The area a release would dock into: absorbs the floating player's outer margin plus symmetric padding so the highlight frames it cleanly. */
    const dockArea = (edge: PlayerDock["edge"], current: PlayerSize): {area: Rect; dock: PlayerDock} => {
        const page = getPageBounds();
        const size = clampDock(edge, (edge === "bottom" ? current.height : current.width) + MARGIN * 2);

        // The player floats at the bottom right: it docks as a full-width strip along the bottom or a full-height column on the right.
        return edge === "bottom"
            ? {area: {...page, top: page.top + page.height - (size + chrome()), height: size + chrome()}, dock: {edge, size}}
            : {area: {...page, left: page.left + page.width - size, width: size}, dock: {edge, size}};
    };

    const startDrag = (axis: Axis) => (event: PointerEvent<HTMLElement>) => {
        const start = measure();
        const active = dragRef.current;
        const alreadyDragging = active && active.element.isConnected && active.element.hasPointerCapture(active.pointerId);

        if (event.button !== 0 || alreadyDragging || !start) {
            return;
        }

        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        dragRef.current = {
            axis,
            pointerId: event.pointerId,
            element: event.currentTarget,
            x: event.clientX,
            y: event.clientY,
            start,
            latest: null,
            result: null,
        };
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
        // A window without room for a dock just stops the player at the page's edge; fullscreen always fits.
        const target = tooWide && tooTall
            ? "full"
            : tooTall && canDock("right") ? "right" : tooWide && canDock("bottom") ? "bottom" : null;
        const size = clampFree({width: drag.start.width + dx, height: drag.start.height + dy});

        if (target === "full") {
            drag.latest = {size, target, highlight: page, pull: null};
            drag.result = {type: "expand"};
        } else if (target) {
            // The dock is as thick as the size dragged to: with the corner handle the other axis may have changed too.
            const {area, dock: nextDock} = dockArea(target, size);

            drag.latest = {size, target, highlight: area, pull: null};
            drag.result = {type: "dock", dock: nextDock};
        } else {
            drag.latest = {size, target, highlight: null, pull: null};
            drag.result = {type: "size", size};
        }
        onPreview(drag.latest);
    };

    /** Where a floating player of this size lands: the bottom right corner. */
    const floatingArea = ({width, height}: PlayerSize): Rect => ({
        left: layoutWidth() - MARGIN - width,
        top: window.innerHeight - MARGIN - height - chrome(),
        width,
        height: height + chrome(),
    });

    const moveDocked = (drag: Drag, event: PointerEvent, edge: PlayerDock["edge"]) => {
        if (drag.axis === (edge === "bottom" ? "height" : "width")) {
            // The thickness handle sits on the inner edge (top of a bottom dock, left of a right one), so dragging it away from the page edge grows the player.
            // Pushing 32px past where the docked player stops growing previews fullscreen.
            const page = getPageBounds();
            const delta = edge === "bottom" ? drag.y - event.clientY : drag.x - event.clientX;
            const start = edge === "bottom" ? drag.start.height : drag.start.width;
            const max = dockLimit(edge);
            const size = fit(start + delta, edge === "bottom" ? MIN_HEIGHT : MIN_WIDTH, max);

            if (delta > 0 && start + delta >= max + MARGIN * 2) {
                drag.latest = {dockSize: size, target: "full", highlight: page, pull: null};
                drag.result = {type: "expand"};
            } else {
                drag.latest = {dockSize: size, target: null, highlight: null, pull: null};
                drag.result = {type: "dock", dock: {edge, size}};
            }
        } else {
            // The other handle sits on the edge the player spans (left of a bottom strip, top of a right column). Pulling it
            // inward shows a strip along that edge until crossing the threshold, then previews the floating player.
            const inward = edge === "bottom" ? event.clientX - drag.x : event.clientY - drag.y;

            if (inward >= UNDOCK_THRESHOLD) {
                // Track the cursor directly on the pulled axis, and inset the other axis symmetrically (the inverse of dockArea's + MARGIN * 2).
                const floating = edge === "bottom"
                    ? clampFree({
                        width: layoutWidth() - MARGIN - event.clientX,
                        height: drag.start.height - MARGIN * 2,
                    })
                    : clampFree({
                        width: drag.start.width - MARGIN * 2,
                        height: window.innerHeight - MARGIN - chrome() - event.clientY,
                    });

                drag.latest = {size: floating, target: null, highlight: floatingArea(floating), pull: null};
                drag.result = {type: "undock", size: floating};
            } else if (inward > 0 && asideRef.current) {
                const rect = asideRef.current.getBoundingClientRect();
                const depth = Math.min(inward, UNDOCK_THRESHOLD);

                drag.latest = {
                    target: null,
                    highlight: null,
                    pull: {
                        ...(edge === "bottom" ? {left: depth} : {top: depth}),
                        rect: {left: rect.left, top: rect.top, width: rect.width, height: rect.height},
                    },
                };
                drag.result = null;
            } else {
                drag.latest = {target: null, highlight: null, pull: null};
                drag.result = null;
            }
        }
        onPreview(drag.latest);
    };

    const moveExpanded = (drag: Drag, event: PointerEvent) => {
        const page = getPageBounds();
        const asideRect = asideRef.current?.getBoundingClientRect();
        const rect = asideRect ? {left: asideRect.left, top: asideRect.top, width: asideRect.width, height: asideRect.height} : page;

        if (drag.axis === "height") {
            // Pulling the top edge down exits fullscreen into a bottom dock.
            const inward = event.clientY - drag.y;

            if (inward >= UNDOCK_THRESHOLD) {
                const size = clampDock("bottom", window.innerHeight - chrome() - event.clientY);
                const area = {...page, top: page.top + page.height - (size + chrome()), height: size + chrome()};

                drag.latest = {target: "bottom", highlight: area, pull: null};
                drag.result = {type: "dock", dock: {edge: "bottom", size}};
            } else if (inward > 0) {
                drag.latest = {target: null, highlight: null, pull: {top: Math.min(inward, UNDOCK_THRESHOLD), rect}};
                drag.result = null;
            } else {
                drag.latest = {target: null, highlight: null, pull: null};
                drag.result = null;
            }
        } else if (drag.axis === "width") {
            // Pulling the left edge right exits fullscreen into a right dock.
            const inward = event.clientX - drag.x;

            if (inward >= UNDOCK_THRESHOLD) {
                const size = clampDock("right", layoutWidth() - event.clientX);
                const area = {...page, left: page.left + page.width - size, width: size};

                drag.latest = {target: "right", highlight: area, pull: null};
                drag.result = {type: "dock", dock: {edge: "right", size}};
            } else if (inward > 0) {
                drag.latest = {target: null, highlight: null, pull: {left: Math.min(inward, UNDOCK_THRESHOLD), rect}};
                drag.result = null;
            } else {
                drag.latest = {target: null, highlight: null, pull: null};
                drag.result = null;
            }
        } else {
            // Pulling the top-left corner inward exits fullscreen straight to a floating player.
            const inwardX = event.clientX - drag.x;
            const inwardY = event.clientY - drag.y;
            const distance = Math.hypot(Math.max(0, inwardX), Math.max(0, inwardY));

            if (distance >= UNDOCK_THRESHOLD) {
                const floating = clampFree({
                    width: layoutWidth() - MARGIN - event.clientX,
                    height: window.innerHeight - MARGIN - chrome() - event.clientY,
                });

                drag.latest = {size: floating, target: null, highlight: floatingArea(floating), pull: null};
                drag.result = {type: "undock", size: floating};
            } else if (inwardX > 0 || inwardY > 0) {
                drag.latest = {
                    target: null,
                    highlight: null,
                    pull: {
                        left: Math.min(Math.max(0, inwardX), UNDOCK_THRESHOLD),
                        top: Math.min(Math.max(0, inwardY), UNDOCK_THRESHOLD),
                        rect,
                    },
                };
                drag.result = null;
            } else {
                drag.latest = {target: null, highlight: null, pull: null};
                drag.result = null;
            }
        }
        onPreview(drag.latest);
    };

    const moveDrag = (event: PointerEvent) => {
        const drag = dragRef.current;

        if (!drag || drag.pointerId !== event.pointerId) {
            return;
        }

        if (expanded) {
            moveExpanded(drag, event);
        } else if (dock) {
            moveDocked(drag, event, dock.edge);
        } else {
            moveFloating(drag, event);
        }
    };

    const endDrag = (event: PointerEvent) => {
        const drag = dragRef.current;

        if (!drag || drag.pointerId !== event.pointerId) {
            return;
        }

        const result = drag.result;
        dragRef.current = null;

        if (result) {
            onCommit(result);
        }
        onPreview(null);
    };

    // A cancelled gesture must not dock or resize anything.
    const cancelDrag = (event: PointerEvent) => {
        const drag = dragRef.current;

        if (!drag || drag.pointerId !== event.pointerId) {
            return;
        }

        dragRef.current = null;
        onPreview(null);
    };

    const handleKey = (event: KeyboardEvent) => {
        if (event.key === "Delete" || event.key === "Backspace") {
            event.preventDefault();
            onCommit(expanded ? {type: "restore"} : dock ? {type: "dock", dock: null} : {type: "size", size: null});
            return;
        }

        if (expanded) {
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
        onDoubleClick: () => onCommit(expanded ? {type: "restore"} : dock ? {type: "dock", dock: null} : {type: "size", size: null}),
    });
    const handleStyles = "absolute z-30 hidden touch-none sm:block";
    // Keep a 6px hit target while matching the corner handle's 3px visual stroke.
    const horizontalHighlight = "after:pointer-events-none after:absolute after:inset-x-0 after:top-0 after:h-[3px] hover:after:bg-primary-500/60 focus-visible:after:bg-primary-500/60";
    const verticalHighlight = "after:pointer-events-none after:absolute after:inset-y-0 after:left-0 after:w-[3px] hover:after:bg-primary-500/60 focus-visible:after:bg-primary-500/60";

    if (expanded) {
        return (
            <>
                {dockRoom.right && (
                    <div
                        aria-hidden="true"
                        title="Drag inward to dock right, double-click to exit fullscreen"
                        {...dragProps("width")}
                        className={cn(handleStyles, "inset-y-0 left-0 w-1.5 cursor-ew-resize", verticalHighlight)}
                    />
                )}
                {dockRoom.bottom && (
                    <div
                        aria-hidden="true"
                        title="Drag inward to dock bottom, double-click to exit fullscreen"
                        {...dragProps("height")}
                        className={cn(handleStyles, "inset-x-0 top-0 h-1.5 cursor-ns-resize", horizontalHighlight)}
                    />
                )}
                <button
                    type="button"
                    aria-label="Exit fullscreen by dragging inward or pressing Delete."
                    title="Drag inward to undock, double-click to exit fullscreen"
                    onKeyDown={handleKey}
                    {...dragProps("both")}
                    className={cn(handleStyles, "left-0 top-0 size-5 cursor-nwse-resize text-white/80 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500")}
                >
                    <span aria-hidden="true" className="absolute inset-0 border-l-[3px] border-t-[3px] border-current"/>
                </button>
            </>
        );
    }

    if (dock) {
        const label = dock.edge === "bottom" ? "Resize docked player. Use the up and down arrow keys; press Delete to undock." : "Resize docked player. Use the left and right arrow keys; press Delete to undock.";

        return (
            <>
                <button
                    type="button"
                    aria-label={label}
                    title="Drag to resize, drag past the max size for fullscreen, double-click to undock"
                    onKeyDown={handleKey}
                    {...dragProps(dock.edge === "bottom" ? "height" : "width")}
                    className={cn(
                        handleStyles,
                        "bg-transparent focus-visible:outline-none",
                        dock.edge === "bottom"
                            ? cn("inset-x-0 top-0 h-1.5 cursor-ns-resize", horizontalHighlight)
                            : cn("inset-y-0 left-0 w-1.5 cursor-ew-resize", verticalHighlight),
                    )}
                />
                {/* The edge along the page: pulling it inward makes the player float again. */}
                <div
                    aria-hidden="true"
                    title="Drag inward to undock"
                    {...dragProps(dock.edge === "bottom" ? "width" : "height")}
                    className={cn(
                        handleStyles,
                        dock.edge === "bottom"
                            ? cn("inset-y-0 left-0 w-1.5 cursor-ew-resize", verticalHighlight)
                            : cn("inset-x-0 top-0 h-1.5 cursor-ns-resize", horizontalHighlight),
                    )}
                />
            </>
        );
    }

    return (
        <>
            <div aria-hidden="true" {...dragProps("width")}
                 className={cn(handleStyles, "inset-y-0 left-0 w-1.5 cursor-ew-resize", verticalHighlight)}/>
            <div aria-hidden="true" {...dragProps("height")}
                 className={cn(handleStyles, "inset-x-0 top-0 h-1.5 cursor-ns-resize", horizontalHighlight)}/>
            <button
                type="button"
                aria-label="Resize preview player. Use the arrow keys; press Delete to reset."
                title="Drag to resize, double-click to reset. Drag past the page edge to dock: up for a column on the right, left for a strip along the bottom, or both for fullscreen."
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
