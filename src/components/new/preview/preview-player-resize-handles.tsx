"use client";

import {useRef, type KeyboardEvent, type PointerEvent, type RefObject} from "react";
import type {PlayerSize} from "@/lib/preferences";
import {cn} from "@/lib/utils";

const MIN_WIDTH = 480;
const MIN_HEIGHT = 220;
const MARGIN = 32;
const SIDEBAR_WIDTH = 288;
const KEY_STEP = 20;

type Axis = "width" | "height" | "both";

interface Drag {
    axis: Axis;
    x: number;
    y: number;
    start: PlayerSize;
    latest: PlayerSize | null;
}

interface ResizeHandlesProps {
    asideRef: RefObject<HTMLElement | null>;
    viewportRef: RefObject<HTMLDivElement | null>;
    onDrag: (size: PlayerSize) => void;
    /** `null` restores the default size. */
    onCommit: (size: PlayerSize | null) => void;
}

/** Handles on the docked player's free edges; it is anchored bottom right, so they grow it up and left. */
const PreviewPlayerResizeHandles = ({asideRef, viewportRef, onDrag, onCommit}: ResizeHandlesProps) => {
    const dragRef = useRef<Drag | null>(null);

    const measure = (): PlayerSize | null => (
        asideRef.current && viewportRef.current
            ? {width: asideRef.current.offsetWidth, height: viewportRef.current.offsetHeight}
            : null
    );

    const clamp = ({width, height}: PlayerSize): PlayerSize => {
        const chrome = (asideRef.current?.offsetHeight ?? 0) - (viewportRef.current?.offsetHeight ?? 0);
        const maxWidth = window.innerWidth - MARGIN - (window.innerWidth >= 768 ? SIDEBAR_WIDTH : 0);
        const maxHeight = window.innerHeight - chrome - MARGIN;

        return {
            width: Math.round(Math.min(Math.max(width, MIN_WIDTH), maxWidth)),
            height: Math.round(Math.min(Math.max(height, MIN_HEIGHT), maxHeight)),
        };
    };

    const startDrag = (axis: Axis) => (event: PointerEvent<HTMLElement>) => {
        const start = measure();

        if (event.button !== 0 || !start) {
            return;
        }

        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        dragRef.current = {axis, x: event.clientX, y: event.clientY, start, latest: null};
    };

    const moveDrag = (event: PointerEvent) => {
        const drag = dragRef.current;

        if (!drag) {
            return;
        }

        const dx = drag.axis === "height" ? 0 : drag.x - event.clientX;
        const dy = drag.axis === "width" ? 0 : drag.y - event.clientY;

        // A click without movement must not pin the default layout to fixed pixels.
        if (!drag.latest && dx === 0 && dy === 0) {
            return;
        }

        drag.latest = clamp({width: drag.start.width + dx, height: drag.start.height + dy});
        onDrag(drag.latest);
    };

    const endDrag = () => {
        const latest = dragRef.current?.latest;
        dragRef.current = null;

        if (latest) {
            onCommit(latest);
        }
    };

    const handleKey = (event: KeyboardEvent) => {
        if (event.key === "Delete" || event.key === "Backspace") {
            event.preventDefault();
            onCommit(null);
            return;
        }

        const step = KEY_STEP * (event.shiftKey ? 4 : 1);
        const delta = {
            ArrowLeft: [step, 0],
            ArrowRight: [-step, 0],
            ArrowUp: [0, step],
            ArrowDown: [0, -step],
        }[event.key];
        const current = measure();

        if (delta && current) {
            event.preventDefault();
            onCommit(clamp({width: current.width + delta[0], height: current.height + delta[1]}));
        }
    };

    const dragProps = (axis: Axis) => ({
        onPointerDown: startDrag(axis),
        onPointerMove: moveDrag,
        onPointerUp: endDrag,
        onPointerCancel: endDrag,
        onDoubleClick: () => onCommit(null),
    });
    const handleStyles = "absolute z-30 hidden touch-none sm:block";

    return (
        <>
            <div aria-hidden="true" {...dragProps("width")}
                 className={cn(handleStyles, "inset-y-0 left-0 w-1.5 cursor-ew-resize hover:bg-primary-500/60")}/>
            <div aria-hidden="true" {...dragProps("height")}
                 className={cn(handleStyles, "inset-x-0 top-0 h-1.5 cursor-ns-resize hover:bg-primary-500/60")}/>
            <button
                type="button"
                aria-label="Resize preview player. Use the arrow keys; press Delete to reset."
                title="Drag to resize, double-click to reset"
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
