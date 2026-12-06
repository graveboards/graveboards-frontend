import {orderedStatuses} from "@/lib/request-status-actions";
import type {Request, RequestStatus} from "@/types/request";

/** Every status the board can show, in the order a request usually moves through them. */
export const boardStatuses: readonly RequestStatus[] = orderedStatuses;

/** Requests loaded per column; scrolling to the end of a column loads another page of the same size. */
export const BOARD_PAGE_SIZE = 12;

type StatusOperators = {
    eq?: unknown;
    neq?: unknown;
    in?: unknown[];
    not_in?: unknown[];
    is_null?: boolean;
    gt?: number;
    gte?: number;
    lt?: number;
    lte?: number;
};

/** Whether a filter the user applied to the status field lets this status through. */
export const statusFilterAllows = (filter: unknown, status: RequestStatus): boolean => {
    if (filter === undefined || filter === null) return true;
    if (typeof filter !== "object") return filter === status;

    const {eq, neq, in: anyOf, not_in: noneOf, is_null: isNull, gt, gte, lt, lte} = filter as StatusOperators;

    // A request always has a status.
    return isNull !== true
        && (eq === undefined || eq === status)
        && (neq === undefined || neq !== status)
        && (anyOf === undefined || anyOf.includes(status))
        && (noneOf === undefined || !noneOf.includes(status))
        && (gt === undefined || status > gt)
        && (gte === undefined || status >= gte)
        && (lt === undefined || status < lt)
        && (lte === undefined || status <= lte);
};

type SortLayer = {field: string; order?: string};

/** The request's value for a sorting field such as "Request.created_at", or `undefined` if it is not on the request itself. */
const sortValue = (request: Request, field: string, moved: boolean): string | number | boolean | undefined => {
    const [model, name] = field.split(".");
    if (model !== "Request") return undefined;
    // The backend stamps a change with the time it happened.
    if (name === "updated_at" && moved) return Date.now();

    const value = (request as unknown as Record<string, unknown>)[name];
    if (name === "created_at" || name === "updated_at") return typeof value === "string" ? Date.parse(value) : undefined;
    return typeof value === "string" || typeof value === "number" || typeof value === "boolean" ? value : undefined;
};

/** Negative if `a` belongs before `b` in a list sorted by `sorting`; zero if the sorting cannot tell them apart. */
const compareBySorting = (a: Request, b: Request, sorting: readonly SortLayer[], aMoved: boolean): number => {
    for (const {field, order} of sorting) {
        const left = sortValue(a, field, aMoved);
        const right = sortValue(b, field, false);
        if (left === undefined || right === undefined || left === right) continue;

        const result = left < right ? -1 : 1;
        return order === "desc" ? -result : result;
    }

    return 0;
};

/**
 * Puts requests that were just moved into a column where the column's sorting would place them among its loaded
 * requests, so they do not jump when the backend confirms. Where the sorting cannot tell, they go on top.
 */
export const insertMoved = (loaded: readonly Request[], moved: readonly Request[], sorting: readonly SortLayer[] | undefined): Request[] => {
    if (!sorting?.length) return [...moved, ...loaded];

    const result = [...loaded];
    moved.forEach((request) => {
        const index = result.findIndex((other) => compareBySorting(request, other, sorting, true) <= 0);
        result.splice(index === -1 ? result.length : index, 0, request);
    });
    return result;
};
