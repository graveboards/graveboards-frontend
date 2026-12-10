"use client";

import {useEffect, useMemo, useRef, type FC} from "react";
import {FaCircleNotch} from "react-icons/fa6";
import {Button} from "@/components/ui/button";
import {useAPIInfinite} from "@/hooks/use-swr-infinite-wrapper";
import {BOARD_PAGE_SIZE, insertMoved, statusFilterAllows} from "@/lib/request-board";
import {cn} from "@/lib/utils";
import {RequestsEndpoint} from "@/types/endpoints";
import type {RequestStatus} from "@/types/request";
import {BoardCard} from "./board-card";
import {useIsNarrow} from "./board-card-face";
import {useRequestBoard} from "./board-context";

/** One column's requests: a page at a time, with this session's unconfirmed moves on top. */
export const useBoardColumn = (statuses: readonly RequestStatus[]) => {
    const board = useRequestBoard();
    const {params} = board;
    // A status the user's own filter rules out stays empty instead of showing requests they filtered away.
    // Keyed by value: callers pass a new array on every render.
    const statusKey = statuses.join(",");
    const allowed = useMemo(
        () => (statusKey ? statusKey.split(",") : []).map(Number).filter((status) => statusFilterAllows(params.filters?.status, status as RequestStatus)) as RequestStatus[],
        [statusKey, params.filters?.status],
    );
    const columnParams = useMemo(() => ({
        ...params,
        limit: BOARD_PAGE_SIZE,
        filters: {...params.filters, status: {in: [...allowed]}},
    }), [params, allowed]);
    const {items, error, size, setSize, isLoading, isValidating, isReachingEnd, mutate} = useAPIInfinite(
        RequestsEndpoint, columnParams, undefined, undefined, allowed.length > 0,
    );
    const movedInto = board.movedInto(allowed);
    const requests = insertMoved(items.filter((request) => !board.isMovedAway(request)), movedInto, params.sorting);
    const total = allowed.length > 0 ? board.count(allowed) : 0;

    return {
        requests,
        /** Requests moved into this column and not yet confirmed. */
        movedIds: movedInto.map(({id}) => id),
        total,
        isFilteredOut: allowed.length === 0,
        isLoading,
        isLoadingMore: isValidating && !isLoading,
        error,
        retry: () => void mutate(),
        hasMore: allowed.length > 0 && !isLoading && !error && !isReachingEnd,
        loadMore: () => void setSize(size + 1),
    };
};

/** Props to spread on whatever should accept a held request for `status`. */
export const useStatusDrop = (status: RequestStatus) => {
    const board = useRequestBoard();

    return {
        isDragging: board.dragging !== null,
        canDrop: board.canDropOn(status),
        isOver: board.hover === status,
        props: {"data-drop-status": status},
    };
};

/** While a card is held: places it can land get an outline, the others fade. */
export const dropClassName = ({isDragging, canDrop, isOver}: ReturnType<typeof useStatusDrop>) => cn(
    "outline-offset-2 transition-[opacity,outline-color,background-color] duration-150",
    isDragging && !canDrop && "opacity-40",
    isDragging && canDrop && "outline-2 outline-dashed outline-primary-400/70",
    isOver && "bg-primary-500/10 outline-solid outline-primary-500 dark:bg-primary-500/15",
);

interface ColumnCardsProps {
    statuses: readonly RequestStatus[];
    emptyLabel?: string;
}

/** Space kept between a card brought into view and the edge of the column, so it clears the fade. */
const SCROLL_MARGIN = 40;

/** Whether the column scrolls on its own; on small screens it grows with the page instead. */
const isScrolling = (scroller: HTMLElement) => getComputedStyle(scroller).overflowY !== "visible";

/** What the next page's marker is watched against: the column's own scroll area, or the window where there is none. */
const scrollerOf = (marker: HTMLElement) => {
    const scroller = marker.closest<HTMLElement>("[data-column-scroller]");
    return scroller && isScrolling(scroller) ? scroller : null;
};

/** The cards of one column. */
export const ColumnCards: FC<ColumnCardsProps> = ({statuses, emptyLabel = "Nothing here"}) => {
    const column = useBoardColumn(statuses);
    const container = useRef<HTMLDivElement>(null);
    const sentinel = useRef<HTMLDivElement>(null);
    const loadMore = useRef(column.loadMore);
    loadMore.current = column.loadMore;
    const announced = useRef<ReadonlySet<number>>(new Set());
    const movedKey = column.movedIds.join(",");
    const isNarrow = useIsNarrow();

    // Looks again after each page, so a column that is still not full keeps loading.
    useEffect(() => {
        const marker = sentinel.current;
        if (!marker || !column.hasMore || column.isLoadingMore) return;

        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) loadMore.current();
        }, {root: scrollerOf(marker), rootMargin: "0px 0px 240px 0px"});
        observer.observe(marker);

        return () => observer.disconnect();
        // Whether the column scrolls on its own changes with the screen width, and with it what the marker is watched against.
    }, [column.hasMore, column.isLoadingMore, column.requests.length, isNarrow]);

    // A card dropped here may sort outside the part of the column that is showing; bring it into view.
    useEffect(() => {
        const ids = movedKey ? movedKey.split(",").map(Number) : [];
        const arrived = ids.filter((id) => !announced.current.has(id)).at(-1);
        announced.current = new Set(ids);
        if (arrived === undefined) return;

        const card = container.current?.querySelector<HTMLElement>(`[data-request-id="${arrived}"]`);
        const scroller = card?.closest<HTMLElement>("[data-column-scroller]");
        if (!card || !scroller) return;

        // Where the column grows with the page instead of scrolling, the page does the scrolling.
        if (!isScrolling(scroller)) return card.scrollIntoView({block: "nearest", behavior: "smooth"});

        const cardBox = card.getBoundingClientRect();
        const scrollerBox = scroller.getBoundingClientRect();
        // Clear of the fade at either edge.
        const above = cardBox.top - (scrollerBox.top + SCROLL_MARGIN);
        const below = cardBox.bottom - (scrollerBox.bottom - SCROLL_MARGIN);
        if (above < 0) scroller.scrollBy({top: above, behavior: "smooth"});
        else if (below > 0) scroller.scrollBy({top: Math.min(below, above), behavior: "smooth"});
    }, [movedKey]);

    return (
        <div ref={container} className="flex min-w-0 flex-col gap-2" aria-busy={column.isLoading}>
            <div role="list" className="flex min-w-0 flex-col gap-2">
                {column.isLoading && column.requests.length === 0 && <ColumnSkeleton/>}
                {column.requests.map((request) => <BoardCard key={request.id} request={request}/>)}
            </div>
            {!column.isLoading && !column.error && column.requests.length === 0 && (
                <p className="rounded-xl border border-dashed border-tertiary-300 px-3 py-6 text-center text-sm text-tertiary-600 dark:text-tertiary-400 dark:border-tertiary-700">
                    {column.isFilteredOut ? "Hidden by your filters" : emptyLabel}
                </p>
            )}
            {column.error && (
                <div role="alert" className="flex items-center justify-between gap-2 text-sm text-primary-500">
                    <span>Failed to load.</span>
                    <Button type="button" size="sm" variant="clear" onClick={column.retry}>Retry</Button>
                </div>
            )}
            {/* The next page loads as this scrolls into view. */}
            {column.hasMore && <div ref={sentinel} aria-hidden="true" className="h-px"/>}
            {column.isLoadingMore && (
                <div role="status" className="flex items-center justify-center gap-2 py-2 text-sm text-tertiary-600 dark:text-tertiary-400">
                    <FaCircleNotch className="size-3 animate-spin" aria-hidden="true"/>
                    Loading more
                </div>
            )}
        </div>
    );
};

const ColumnSkeleton: FC = () => (
    <>
        {[0, 1, 2].map((index) => (
            <div key={index} aria-hidden="true"
                 className="h-52 animate-pulse rounded-xl bg-tertiary-100 max-md:h-16 dark:bg-tertiary-900"/>
        ))}
    </>
);
