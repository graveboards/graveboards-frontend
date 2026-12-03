import {RequestStatuses, type Request, type RequestStatus} from "@/types/request";
import type {User} from "@/types/user";

/** osu! groups whose members can nominate beatmapsets. */
const NOMINATOR_GROUPS = new Set(["nat", "bng", "bng_limited"]);

/** Mirrors the backend check: a nominating group covering one of the set's game modes. */
export const canNominateRequest = (request: Request, user: User | null | undefined): boolean => {
    const modes = new Set<string>(request.beatmapset_snapshot?.beatmap_snapshots.map(({mode}) => mode));

    return user?.profile?.groups?.some(({identifier, playmodes}) => (
        NOMINATOR_GROUPS.has(identifier ?? "") && (playmodes?.some((mode) => modes.has(mode)) ?? false)
    )) ?? false;
};

const statusActionLabels: Record<RequestStatus, string> = {
    [RequestStatuses.Pending]: "Reset to pending",
    [RequestStatuses.OnHold]: "Put on hold",
    [RequestStatuses.Accepted]: "Accept request",
    [RequestStatuses.Modded]: "Mark as modded",
    [RequestStatuses.Nominated]: "Mark as nominated",
    [RequestStatuses.Ranked]: "Mark as ranked",
    [RequestStatuses.Rejected]: "Reject request",
    [RequestStatuses.Cancelled]: "Cancel request",
};

export const getStatusActionLabel = (current: RequestStatus, target: RequestStatus): string => (
    current === RequestStatuses.Cancelled && target === RequestStatuses.Pending
        ? "Reopen request"
        : statusActionLabels[target]
);

/** The usual next steps from each status; closed requests have none. */
const quickStatuses: Partial<Record<RequestStatus, RequestStatus[]>> = {
    [RequestStatuses.Pending]: [RequestStatuses.Accepted, RequestStatuses.Rejected],
    [RequestStatuses.OnHold]: [RequestStatuses.Accepted, RequestStatuses.Rejected],
    [RequestStatuses.Accepted]: [RequestStatuses.Modded, RequestStatuses.Rejected],
    [RequestStatuses.Modded]: [RequestStatuses.Nominated, RequestStatuses.Rejected],
    [RequestStatuses.Nominated]: [RequestStatuses.Ranked],
};

/** Statuses in the order a request usually moves through them. */
const orderedStatuses: RequestStatus[] = [
    RequestStatuses.Pending,
    RequestStatuses.OnHold,
    RequestStatuses.Accepted,
    RequestStatuses.Modded,
    RequestStatuses.Nominated,
    RequestStatuses.Ranked,
    RequestStatuses.Rejected,
    RequestStatuses.Cancelled,
];

interface StaffViewer {
    isRequester: boolean;
    canNominate: boolean;
}

/** What the queue's owner, managers and admins may set, split into card buttons and menu items. */
export const getStaffStatusActions = (current: RequestStatus, {isRequester, canNominate}: StaffViewer) => {
    const allowed = orderedStatuses.filter((target) => {
        if (target === current) return false;
        if (target === RequestStatuses.Nominated) return canNominate;
        // A pending request is the requester's to cancel; the queue rejects it instead.
        if (target === RequestStatuses.Cancelled) return current !== RequestStatuses.Pending || isRequester;
        return true;
    });
    const quick = (quickStatuses[current] ?? []).filter((target) => allowed.includes(target));

    return {quick, menu: allowed.filter((target) => !quick.includes(target))};
};

/** The one change a requester may make to their own request, if any. */
export const getRequesterStatusAction = (
    request: Request,
    current: RequestStatus,
    userId: number | undefined,
): RequestStatus | null => {
    if (userId === undefined || request.user_id !== userId) return null;
    if (current === RequestStatuses.Pending) return RequestStatuses.Cancelled;
    if (current === RequestStatuses.Cancelled && request.status_changed_by_user_id === userId) {
        return RequestStatuses.Pending;
    }
    return null;
};
