import { BeatmapsetSnapshot } from "@/types/beatmapset";
import { Queue } from "@/types/queue";
import {UserProfile} from "@/types/user";

// The numbers are identifiers, not a ranking.
export const RequestStatuses = {
    Pending: 0,
    Rejected: -1,
    Accepted: 1,
    Modded: 2,
    Nominated: 3,
    Ranked: 4,
    OnHold: 5,
    Cancelled: -2,
} as const;

export type RequestStatus = typeof RequestStatuses[keyof typeof RequestStatuses];

export interface Request {
    id: number;
    user_id: number;
    beatmapset_id: number;
    beatmapset_snapshot_id: number;
    queue_id: number;
    comment: string | null;
    mv_checked: boolean;
    created_at: string;
    updated_at: string;
    status: RequestStatus;
    /** Who set the current status; null if never changed or changed automatically. */
    status_changed_by_user_id?: number | null;
    beatmapset_snapshot?: BeatmapsetSnapshot;
    user_profile?: UserProfile;
    queue?: Queue;
}
