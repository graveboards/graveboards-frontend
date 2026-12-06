"use client";

import type {FC, Ref} from "react";
import {createPortal} from "react-dom";
import GridRequestCard from "@/components/requests/cards/grid/grid-request-card";
import type {Request} from "@/types/request";

export interface HeldCardProps {
    request: Request;
    /** Where the card sat when it was picked up. */
    rect: {left: number; top: number; width: number; height: number};
    /** Where in the card the pointer took hold of it, so it tilts around that point. */
    grab: {x: number; y: number};
    /** The board moves it with the pointer by setting `transform` directly. */
    ref: Ref<HTMLDivElement>;
}

/** The card in the pointer's hand: the same card, lifted above the board and following the pointer. */
export const HeldCard: FC<HeldCardProps> = ({request, rect, grab, ref}) => createPortal(
    <div ref={ref} aria-hidden="true" inert
         style={{
             left: rect.left, top: rect.top, width: rect.width, height: rect.height,
             transformOrigin: `${grab.x}px ${grab.y}px`,
         }}
         className="pointer-events-none fixed z-50 cursor-grabbing rounded-xl shadow-2xl shadow-black/60 will-change-transform">
        <GridRequestCard request={request} editMode showQueue={false} compact/>
    </div>,
    document.body,
);
