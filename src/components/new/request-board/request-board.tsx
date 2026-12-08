"use client";

import {useEffect, useRef, type FC, type ReactNode, type RefObject} from "react";
import {MdChevronLeft, MdChevronRight} from "react-icons/md";
import {getRequestStatusPresentation} from "@/components/requests/request-status";
import RequestStatusBadge from "@/components/requests/request-status-badge";
import type {InfiniteParams} from "@/hooks/use-swr-infinite-wrapper";
import {boardStatuses} from "@/lib/request-board";
import {cn} from "@/lib/utils";
import type {RequestStatus} from "@/types/request";
import {ColumnCards, dropClassName, useStatusDrop} from "./board-column";
import {RequestBoardProvider, useRequestBoard} from "./board-context";
import {Count} from "./board-parts";
import {useCollapsedColumns} from "./use-collapsed-columns";
import {useScrollFog} from "./use-scroll-fog";

/** Keeps the previous object while an equal one is passed, so a new but identical query does not refetch. */
const useStableValue = <T,>(value: T): T => {
    const ref = useRef(value);
    if (JSON.stringify(ref.current) !== JSON.stringify(value)) ref.current = value;
    return ref.current;
};

interface RequestBoardProps {
    /** The list's search, filters and sorting. */
    params: InfiniteParams<"Requests">;
}

/**
 * The queue's requests as a board with one column per status, for queue staff to work through.
 * Drag a card to another column, or use the status dropdown on the card.
 */
export const RequestBoard: FC<RequestBoardProps> = ({params}) => (
    <RequestBoardProvider params={useStableValue(params)}>
        <BoardColumns/>
    </RequestBoardProvider>
);

/**
 * Tells the columns how far down the page the board starts, so they can stop short of the bottom of the window
 * and keep the board's own scrollbar in view. It is a CSS variable, so the board does not render again for it.
 */
const useBoardTop = (ref: RefObject<HTMLElement | null>) => {
    useEffect(() => {
        const element = ref.current;
        if (!element) return;

        const update = () => element.style.setProperty("--board-top", `${Math.round(element.getBoundingClientRect().top + window.scrollY)}px`);
        update();
        window.addEventListener("resize", update);
        // What sits above the board decides where it starts, such as the queue header and its description.
        const observer = new ResizeObserver(update);
        for (let node: Element | null = element; node && node !== document.body; node = node.parentElement) {
            for (let sibling = node.previousElementSibling; sibling; sibling = sibling.previousElementSibling) observer.observe(sibling);
        }
        observer.observe(document.body);

        return () => {
            window.removeEventListener("resize", update);
            observer.disconnect();
        };
    }, [ref]);
};

const BoardColumns: FC = () => {
    const fog = useScrollFog("x");
    useBoardTop(fog.ref);
    const board = useRequestBoard();
    const {isCollapsed, setCollapsed} = useCollapsedColumns();

    return (
        <div ref={fog.ref} style={fog.style} data-board-scroller
             // Snapping would pull the board back while the edges scroll it for a held card.
             className={cn("relative -mx-2 -mt-2 overflow-x-auto px-2 pt-2 pb-3 max-md:scroll-pl-2", !board.dragging && "max-md:snap-x max-md:snap-proximity")}>
            {/* As wide as its columns, so the scroller's padding after the last one counts as scrollable space. */}
            <div className="flex w-max min-w-full items-stretch gap-3">
                {boardStatuses.map((status) => {
                    const collapsed = isCollapsed(status, board.count([status]));

                    return <StatusColumn key={status} status={status} isCollapsed={collapsed} onToggle={() => setCollapsed(status, !collapsed)}/>;
                })}
            </div>
        </div>
    );
};

interface StatusColumnProps {
    status: RequestStatus;
    isCollapsed: boolean;
    onToggle: () => void;
}

const columnClassName = "flex shrink-0 snap-start flex-col rounded-2xl bg-tertiary-100 dark:bg-tertiary-950";

const StatusColumn: FC<StatusColumnProps> = ({status, isCollapsed, onToggle}) => {
    const board = useRequestBoard();
    const drop = useStatusDrop(status);
    const {label} = getRequestStatusPresentation(status);
    // The name next to it says it all, so the badge is only decoration.
    const badge = (
        <span aria-hidden="true" className="inline-flex">
            <RequestStatusBadge status={status} size="md" display="icon" className="w-6.5 px-0"/>
        </span>
    );
    const count = <Count value={board.count([status])} className="text-sm font-semibold text-tertiary-600 dark:text-tertiary-400"/>;

    // A folded column still takes a dropped card; its cards are not loaded until it is opened again.
    if (isCollapsed) return (
        <section {...drop.props} aria-label={label} className={cn(columnClassName, "w-14", dropClassName(drop))}>
            <button type="button" aria-expanded={false} aria-label={`Expand ${label} column`} onClick={onToggle}
                    className="flex flex-1 cursor-pointer flex-col items-center gap-3 rounded-2xl px-2 py-3 hover:bg-tertiary-200/70 focus-visible:outline-2 focus-visible:outline-primary-500 dark:hover:bg-tertiary-900">
                <MdChevronRight aria-hidden="true" className="size-5 text-tertiary-500"/>
                {badge}
                {count}
                <span className="text-sm font-semibold whitespace-nowrap [writing-mode:vertical-rl]">{label}</span>
            </button>
        </section>
    );

    return <ExpandedColumn status={status} label={label} badge={badge} count={count} drop={drop} onToggle={onToggle}/>;
};

interface ExpandedColumnProps {
    status: RequestStatus;
    label: string;
    badge: ReactNode;
    count: ReactNode;
    drop: ReturnType<typeof useStatusDrop>;
    onToggle: () => void;
}

// Below the md breakpoint the columns grow with the page, so a swipe never gets caught in a column of its own.
// A component of its own, so the fade's listeners follow the scroll area each time the column is opened.
const ExpandedColumn: FC<ExpandedColumnProps> = ({status, label, badge, count, drop, onToggle}) => {
    const fog = useScrollFog();

    return (
        <section {...drop.props} aria-label={label} className={cn(columnClassName, "w-[min(22rem,calc(100vw-3rem))] gap-2 p-2", dropClassName(drop))}>
            <header className="flex items-center gap-2 px-1 pt-1 pb-2">
                {badge}
                <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">{label}</h2>
                {count}
                <button type="button" aria-expanded={true} aria-label={`Collapse ${label} column`} onClick={onToggle}
                        className="grid size-6 cursor-pointer place-items-center rounded-full text-tertiary-500 hover:bg-tertiary-200 focus-visible:outline-2 focus-visible:outline-primary-500 dark:hover:bg-tertiary-800">
                    <MdChevronLeft aria-hidden="true" className="size-5"/>
                </button>
            </header>
            <div ref={fog.ref} style={fog.style} data-column-scroller
                 className="relative min-h-24 md:max-h-[max(24rem,calc(100dvh-var(--board-top,18rem)-8rem))] md:overflow-y-auto md:overscroll-contain md:pr-0.5">
                <ColumnCards statuses={[status]}/>
            </div>
        </section>
    );
};
