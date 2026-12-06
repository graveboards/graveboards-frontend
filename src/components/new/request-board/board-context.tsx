"use client";

import {createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type FC, type PointerEvent as ReactPointerEvent, type ReactNode} from "react";
import toast from "react-hot-toast";
import {patchRequest, type PatchRequestResult} from "@/actions/requests";
import {useAuth} from "@/context/auth-context";
import {useResourceGroups, type GroupingRequest} from "@/hooks/use-resource-groups";
import {useRevalidateRequests} from "@/hooks/use-revalidate-requests";
import {RequestStatusControlContext} from "@/hooks/use-request-status";
import type {InfiniteParams} from "@/hooks/use-swr-infinite-wrapper";
import {getRequestStatusPresentation} from "@/components/requests/request-status";
import {boardStatuses} from "@/lib/request-board";
import {getStaffStatusOptions} from "@/lib/request-status-actions";
import {RequestsEndpoint} from "@/types/endpoints";
import type {Request, RequestStatus} from "@/types/request";
import {HeldCard} from "./held-card";

/** A change the board shows before the backend has confirmed it. */
interface Move {
    request: Request;
    /** The status the backend still has. */
    from: RequestStatus;
    to: RequestStatus;
}

interface BoardValue {
    /** The list's search, filters and sorting; every column adds its own status filter. */
    params: InfiniteParams<"Requests">;
    statusOf: (request: Request) => RequestStatus;
    /** Statuses the viewer may move this request to, its own included. */
    optionsFor: (request: Request) => RequestStatus[];
    isBusy: (request: Request) => boolean;
    move: (request: Request, to: RequestStatus) => void;
    /** Requests moved here and not yet confirmed, newest first, to show on top of a column. */
    movedInto: (statuses: readonly RequestStatus[]) => Request[];
    isMovedAway: (request: Request) => boolean;
    /** Requests per status for the whole result set, `undefined` until loaded. */
    count: (statuses: readonly RequestStatus[]) => number | undefined;
    /** The request held by the pointer, once it has moved far enough to count as a drag. */
    dragging: Request | null;
    /** The status the held request would move to if released now. */
    hover: RequestStatus | null;
    /** Starts following the pointer from a press on a card; a plain click never becomes a drag. */
    beginDrag: (request: Request, event: ReactPointerEvent, element: HTMLElement) => void;
    canDropOn: (status: RequestStatus) => boolean;
}

/** How far the pointer travels before a press on a card turns into a drag. */
const DRAG_THRESHOLD = 5;
/** Distance from the board's edge where holding a card scrolls the board. */
const SCROLL_EDGE = 72;
const SCROLL_SPEED = 18;

interface Held {
    request: Request;
    rect: {left: number; top: number; width: number; height: number};
    grab: {x: number; y: number};
}

const swallowClick = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
};

/** Holding a card near the board's left or right edge scrolls the board that way. */
const scrollBoard = (x: number) => {
    const scroller = document.querySelector<HTMLElement>("[data-board-scroller]");
    if (!scroller) return;

    const {left, right} = scroller.getBoundingClientRect();
    if (x < left + SCROLL_EDGE) scroller.scrollLeft -= Math.ceil(Math.min(1, (left + SCROLL_EDGE - x) / SCROLL_EDGE) * SCROLL_SPEED);
    else if (x > right - SCROLL_EDGE) scroller.scrollLeft += Math.ceil(Math.min(1, (x - right + SCROLL_EDGE) / SCROLL_EDGE) * SCROLL_SPEED);
};

const BoardContext = createContext<BoardValue | null>(null);

export const useRequestBoard = (): BoardValue => {
    const value = useContext(BoardContext);
    if (!value) throw new Error("useRequestBoard must be used inside a RequestBoardProvider");
    return value;
};

const useStatusCounts = (params: InfiniteParams<"Requests">) => {
    // Calendar-day grouping is not used for statuses, but the endpoint asks for both.
    const [context] = useState<GroupingRequest>(() => ({
        id: "status", reference: new Date().toISOString(), timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    }));
    const {data} = useResourceGroups(RequestsEndpoint, params, context, 0);

    return useMemo(() => {
        if (!data) return undefined;
        const counts = new Map<RequestStatus, number>(boardStatuses.map((status) => [status, 0]));
        data.groups.forEach(({key, count}) => counts.set(Number(key) as RequestStatus, count));
        return counts;
    }, [data]);
};

export const RequestBoardProvider: FC<{params: InfiniteParams<"Requests">; children: ReactNode}> = ({params, children}) => {
    const {user} = useAuth();
    const revalidateRequests = useRevalidateRequests();
    const [moves, setMoves] = useState<ReadonlyMap<number, Move>>(new Map());
    const [held, setHeld] = useState<Held | null>(null);
    const [hover, setHover] = useState<RequestStatus | null>(null);
    const overlayRef = useRef<HTMLDivElement | null>(null);
    const offsetRef = useRef({x: 0, y: 0});
    const sessionRef = useRef<{stop: () => void} | null>(null);
    const movesRef = useRef(moves);
    movesRef.current = moves;
    const lastRefresh = useRef<Promise<unknown>>(Promise.resolve());
    const liveCounts = useStatusCounts(params);
    // While a move is unconfirmed the counts are the ones from before it plus the move, so a refresh that
    // already includes the move cannot be applied twice.
    const settledCounts = useRef(liveCounts);
    if (moves.size === 0) settledCounts.current = liveCounts;
    const counts = settledCounts.current;

    // The held card's own element may be gone by the time it is let go, so the drag lives here, not there.
    useEffect(() => () => sessionRef.current?.stop(), []);

    const statusOf = useCallback((request: Request) => moves.get(request.id)?.to ?? request.status, [moves]);
    const optionsFor = useCallback(
        (request: Request) => getStaffStatusOptions(request, statusOf(request), user),
        [statusOf, user],
    );

    const performMove = useCallback((request: Request, to: RequestStatus, canUndo: boolean) => {
        const pending = movesRef.current.get(request.id);
        const from = pending?.to ?? request.status;
        // One change at a time per request: a second one would race the first.
        if (pending || from === to) return;

        const next = new Map(movesRef.current).set(request.id, {request, from: request.status, to});
        movesRef.current = next;
        setMoves(next);

        void (async () => {
            let result: PatchRequestResult;
            try {
                result = await patchRequest(request.id, {status: to}, from);
            } catch {
                result = {ok: false};
            }

            // Also after a failure: it usually means the request changed since it was loaded.
            // A refresh started by a later move replaces this one, so wait for the last to finish.
            lastRefresh.current = revalidateRequests();
            let waited: Promise<unknown>;
            do {
                waited = lastRefresh.current;
                await waited;
            } while (waited !== lastRefresh.current);
            const rest = new Map(movesRef.current);
            rest.delete(request.id);
            movesRef.current = rest;
            setMoves(rest);

            // Said once the move has settled, so that undoing it is a move like any other.
            if (!result.ok) toast.error(result.reason ?? "Failed to update request status");
            else if (!canUndo) toast.success("Move undone");
            // Not offered when the viewer could not move it back.
            else if (!getStaffStatusOptions({...request, status: to}, to, user).includes(from)) toast.success(`Moved to ${getRequestStatusPresentation(to).label}`);
            else toast.success((message) => (
                <span className="flex items-center gap-3">
                    Moved to {getRequestStatusPresentation(to).label}
                    <button type="button" className="cursor-pointer font-bold text-primary-500 hover:underline"
                            onClick={() => {
                                toast.dismiss(message.id);
                                latest.current.performMove({...request, status: to}, from, false);
                            }}>
                        Undo
                    </button>
                </span>
            ), {duration: 6000});
        })();
    }, [revalidateRequests, user]);

    const move = useCallback((request: Request, to: RequestStatus) => performMove(request, to, true), [performMove]);

    const latest = useRef({statusOf, optionsFor, move, performMove});
    latest.current = {statusOf, optionsFor, move, performMove};

    const placeOverlay = () => {
        const {x, y} = offsetRef.current;
        if (overlayRef.current) overlayRef.current.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(1.5deg) scale(1.02)`;
    };
    const placeOverlayRef = useRef(placeOverlay);
    placeOverlayRef.current = placeOverlay;

    const beginDrag = useCallback((request: Request, event: ReactPointerEvent, element: HTMLElement) => {
        sessionRef.current?.stop();

        const box = element.getBoundingClientRect();
        const rect = {left: box.left, top: box.top, width: box.width, height: box.height};
        const origin = {x: event.clientX, y: event.clientY};
        const pointer = {...origin};
        let active = false;
        let target: RequestStatus | null = null;
        let frame = 0;

        // The column under the pointer, if the request may move there.
        const dropTarget = (): RequestStatus | null => {
            const zone = document.elementFromPoint(pointer.x, pointer.y)?.closest<HTMLElement>("[data-drop-status]");
            if (!zone) return null;
            const status = Number(zone.dataset.dropStatus) as RequestStatus;
            const {statusOf: currentStatus, optionsFor: currentOptions} = latest.current;
            return currentStatus(request) !== status && currentOptions(request).includes(status) ? status : null;
        };

        const tick = () => {
            scrollBoard(pointer.x);
            const next = dropTarget();
            if (next !== target) {
                target = next;
                setHover(next);
            }
            frame = requestAnimationFrame(tick);
        };

        const handleMove = (moveEvent: PointerEvent) => {
            pointer.x = moveEvent.clientX;
            pointer.y = moveEvent.clientY;

            if (!active) {
                if (Math.hypot(pointer.x - origin.x, pointer.y - origin.y) < DRAG_THRESHOLD) return;
                active = true;
                document.body.style.cursor = "grabbing";
                document.body.style.userSelect = "none";
                setHeld({request, rect, grab: {x: origin.x - rect.left, y: origin.y - rect.top}});
                frame = requestAnimationFrame(tick);
            }

            offsetRef.current = {x: pointer.x - origin.x, y: pointer.y - origin.y};
            placeOverlayRef.current();
        };

        const finish = (drop: boolean, released = true) => {
            window.removeEventListener("pointermove", handleMove);
            window.removeEventListener("pointerup", handleUp);
            window.removeEventListener("pointercancel", handleCancel);
            window.removeEventListener("keydown", handleKey);
            sessionRef.current = null;
            if (!active) return;

            cancelAnimationFrame(frame);
            document.body.style.cursor = "";
            document.body.style.userSelect = "";
            offsetRef.current = {x: 0, y: 0};
            // Letting go over the card's link would otherwise open it.
            window.addEventListener("click", swallowClick, {capture: true, once: true});
            const release = () => setTimeout(() => window.removeEventListener("click", swallowClick, true));
            // Escape lets go of the drag while the button is still down; the click comes with the release.
            if (released) release();
            else {
                const done = () => {
                    window.removeEventListener("pointerup", done);
                    window.removeEventListener("pointercancel", done);
                    release();
                };
                window.addEventListener("pointerup", done);
                window.addEventListener("pointercancel", done);
            }

            const to = drop ? dropTarget() : null;
            if (to !== null) latest.current.move(request, to);
            setHeld(null);
            setHover(null);
        };

        function handleUp(upEvent: PointerEvent) {
            pointer.x = upEvent.clientX;
            pointer.y = upEvent.clientY;
            finish(true);
        }

        function handleCancel() {
            finish(false);
        }

        function handleKey(keyEvent: KeyboardEvent) {
            if (keyEvent.key === "Escape") finish(false, false);
        }

        window.addEventListener("pointermove", handleMove);
        window.addEventListener("pointerup", handleUp);
        window.addEventListener("pointercancel", handleCancel);
        window.addEventListener("keydown", handleKey);
        sessionRef.current = {stop: () => finish(false)};
    }, []);

    const dragging = held?.request ?? null;

    const value = useMemo<BoardValue>(() => ({
        params,
        statusOf,
        optionsFor,
        isBusy: (request) => moves.has(request.id),
        move,
        movedInto: (statuses) => [...moves.values()]
            .filter(({to}) => statuses.includes(to))
            .reverse()
            .map(({request, to}) => ({...request, status: to})),
        isMovedAway: (request) => moves.has(request.id),
        count: (statuses) => {
            if (!counts) return undefined;
            const delta = [...moves.values()].reduce((sum, {from, to}) => (
                sum + (statuses.includes(to) ? 1 : 0) - (statuses.includes(from) ? 1 : 0)
            ), 0);
            // A count that already includes a move still being settled would otherwise go below zero.
            return Math.max(0, statuses.reduce((sum, status) => sum + (counts.get(status) ?? 0), delta));
        },
        dragging,
        hover,
        beginDrag,
        canDropOn: (status) => dragging !== null && statusOf(dragging) !== status && optionsFor(dragging).includes(status),
    }), [params, statusOf, optionsFor, moves, move, counts, dragging, hover, beginDrag]);

    const control = useMemo(() => ({statusOf, isBusy: value.isBusy, move}), [statusOf, value, move]);

    return (
        <BoardContext.Provider value={value}>
            <RequestStatusControlContext.Provider value={control}>
                {children}
                {held && (
                    <HeldCard request={held.request} rect={held.rect} grab={held.grab}
                              ref={(element) => {
                                  overlayRef.current = element;
                                  if (element) placeOverlayRef.current();
                              }}/>
                )}
            </RequestStatusControlContext.Provider>
        </BoardContext.Provider>
    );
};
