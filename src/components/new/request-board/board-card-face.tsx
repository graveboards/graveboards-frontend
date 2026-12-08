"use client";

import {useSyncExternalStore, type FC} from "react";
import GridRequestCard from "@/components/requests/cards/grid/grid-request-card";
import ListRequestEditCard from "@/components/requests/cards/list/list-request-edit-card";
import type {Request} from "@/types/request";

/** Tailwind's `md` breakpoint, below which the columns grow with the page, see ExpandedColumn. */
const NARROW_QUERY = "(width < 48rem)";

const subscribe = (notify: () => void) => {
    const query = window.matchMedia(NARROW_QUERY);
    query.addEventListener("change", notify);
    return () => query.removeEventListener("change", notify);
};

/** Whether the screen is a phone's width. The server and the first render say no, so hydration agrees. */
export const useIsNarrow = () => useSyncExternalStore(subscribe, () => window.matchMedia(NARROW_QUERY).matches, () => false);

/**
 * What a request looks like on the board: the grid card with its cover art, or on a phone the compact list card,
 * which shows a few times as many requests per screen. Both are the staff versions and change status through the board.
 */
export const BoardCardFace: FC<{request: Request}> = ({request}) => useIsNarrow()
    ? <ListRequestEditCard request={request}/>
    : <GridRequestCard request={request} editMode showQueue={false} compact/>;
