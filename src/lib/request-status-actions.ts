import {RequestStatuses, type Request, type RequestStatus} from "@/types/request";
import type {User} from "@/types/user";

/** osu! groups whose members can nominate beatmapsets. */
const NOMINATOR_GROUPS = new Set(["nat", "bng", "bng_limited"]);

/** Mirrors the backend check: a nominating group covering one of the set's game modes. */
const canNominateRequest =(request: Request, user: User | null | undefined): boolean => {
    const modes = new Set<string>(request.beatmapset_snapshot?.beatmap_snapshots.map(({mode}) => mode));

    return user?.profile?.groups?.some(({identifier, playmodes}) => (
        NOMINATOR_GROUPS.has(identifier ?? "") && (playmodes?.some((mode) => modes.has(mode)) ?? false)
    )) ?? false;
};

/** The statuses with a card button, in the order the buttons appear. */
const buttonStatuses: RequestStatus[] = [RequestStatuses.Pending, RequestStatuses.Rejected, RequestStatuses.Accepted];

/** The two of the three that differ from the current status; any other status gets the same two as Pending. */
export const getStaffButtonStatuses = (current: RequestStatus): RequestStatus[] => (
    buttonStatuses.filter((target) => target !== current).slice(-2)
);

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

/** What the queue's owner, managers and admins find in the status list: the current status and what they may set. */
export const getStaffStatusOptions = (
    request: Request,
    current: RequestStatus,
    user: User | null | undefined,
): RequestStatus[] => {
    const isRequester = user?.id === request.user_id;
    const canNominate = canNominateRequest(request, user);

    return orderedStatuses.filter((target) => {
        if (target === current) return true;
        if (target === RequestStatuses.Nominated) return canNominate;
        // A pending request is the requester's to cancel; the queue rejects it instead.
        if (target === RequestStatuses.Cancelled) return current !== RequestStatuses.Pending || isRequester;
        return true;
    });
};

/** The current status and the one change a requester may make to their own request, if any. */
export const getRequesterStatusOptions = (
    request: Request,
    current: RequestStatus,
    userId: number | undefined,
): RequestStatus[] => {
    if (userId === undefined || request.user_id !== userId) return [current];
    if (current === RequestStatuses.Pending) return [current, RequestStatuses.Cancelled];
    if (current === RequestStatuses.Cancelled && request.status_changed_by_user_id === userId) {
        return [RequestStatuses.Pending, current];
    }
    return [current];
};
