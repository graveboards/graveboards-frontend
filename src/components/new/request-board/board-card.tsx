"use client";

import type {FC, PointerEvent} from "react";
import {cn} from "@/lib/utils";
import type {Request} from "@/types/request";
import {BoardCardFace} from "./board-card-face";
import {useRequestBoard} from "./board-context";

/** Controls inside the card keep their own click; everything else on it can pick the card up. */
const INTERACTIVE = "button, select, input, textarea, [role=combobox], [role=listbox], [role=menu]";

/**
 * A request card that can be picked up and dropped onto another status. The card is the one used everywhere else,
 * see BoardCardFace, and its status changes go through the board, see RequestStatusControlContext.
 * While it is held, a dashed outline marks the spot it came from.
 */
export const BoardCard: FC<{request: Request}> = ({request}) => {
    const board = useRequestBoard();
    const status = board.statusOf(request);
    const isBusy = board.isBusy(request);
    const canDrag = board.optionsFor(request).length > 1 && !isBusy;
    const isHeld = board.dragging?.id === request.id;

    const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
        // Touch keeps scrolling the board; the status dropdown moves cards there.
        if (!canDrag || event.button !== 0 || event.pointerType === "touch") return;
        // Events from the card's own popups bubble through React portals.
        if (!event.currentTarget.contains(event.target as Node)) return;
        if ((event.target as Element).closest(INTERACTIVE)) return;

        board.beginDrag({...request, status}, event, event.currentTarget);
    };

    return (
        <div role="listitem" data-request-id={request.id} onPointerDown={handlePointerDown}
             // The card's link and images would otherwise start the browser's own drag.
             onDragStart={(event) => event.preventDefault()}
             className={cn(
                 "relative min-w-0",
                 canDrag && "cursor-grab select-none",
                 isBusy && "opacity-70 transition-opacity duration-150",
             )}>
            <div className={cn("min-w-0", isHeld && "invisible")}>
                <BoardCardFace request={request}/>
            </div>
            {isHeld && (
                <div aria-hidden="true"
                     className="absolute inset-0 rounded-xl border-2 border-dashed border-primary-400/70 bg-primary-500/5"/>
            )}
        </div>
    );
};
