"use server";

import {verifySession} from "@/actions/session";
import {Request, type RequestStatus} from "@/types/request";
import {SERVER_API_URL} from "@/lib/server-api-url";

const API_URL = SERVER_API_URL;

interface PostRequest {
    beatmapset_id: number;
    comment: string;
    mv_checked: boolean;
    user_id: number;
    queue_id: number;
}

export type RequestSubmission =
    | {ok: true; task_id: string}
    | {ok: false; reason?: string};

export interface RequestTask {
    completed_at: string | null;
    failed_at: string | null;
}

export const getRequests = async (params: URLSearchParams) => {
    const session = await verifySession();

    if (!session) {
        return [];
    }

    const response = await fetch(`${API_URL}/search?${params}`, {
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${session.token}`
        }
    });

    if (!response.ok) {
        throw new Error("Failed to fetch requests.");
    }

    return await response.json() as Request[];
};


export const postRequest = async (request: PostRequest): Promise<RequestSubmission> => {
    const session = await verifySession();

    if (!session) {
        return {ok: false};
    }

    const response = await fetch(`${API_URL}/requests`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${session.token}`
        },
        body: JSON.stringify(request)
    });

    if (!response.ok) {
        const explained = response.status === 422 || response.status === 404 || EXPLAINED_REFUSALS.has(response.status);
        const problem: {detail?: unknown} | null = explained ? await response.json().catch(() => null) : null;
        const reason = typeof problem?.detail === "string"
            ? problem.detail.replace(/^\d{3}:\s*/, "")
            : undefined;

        return {ok: false, reason};
    }

    // Task IDs are 63-bit hashes, which JSON.parse would round, so read the digits as text.
    const taskId = (await response.text()).match(/"task_id"\s*:\s*"?(\d+)/)?.[1];

    return taskId ? {ok: true, task_id: taskId} : {ok: false};
};

export const getRequestTask = async (taskId: string) => {
    const session = await verifySession();

    if (!session) {
        return;
    }

    const response = await fetch(`${API_URL}/requests/tasks/${taskId}`, {
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${session.token}`
        },
        cache: "no-store",
    });

    if (!response.ok) {
        return null;
    }

    return await response.json() as RequestTask;
};

export interface PatchRequestResult {
    ok: boolean;
    /** Why the backend refused the change, in words meant for whoever made it. */
    reason?: string;
}

// For any other status, `detail` says nothing useful to the person changing the request.
const EXPLAINED_REFUSALS = new Set([400, 403, 409]);

const readRefusalReason = async (response: Response) => {
    if (!EXPLAINED_REFUSALS.has(response.status)) {
        return undefined;
    }

    const problem: {detail?: unknown} | null = await response.json().catch(() => null);

    // Some details repeat the status code in front: "400: The beatmapset is already ranked on osu!"
    return typeof problem?.detail === "string" ? problem.detail.replace(/^\d{3}:\s*/, "") : undefined;
};

/** `fromStatus` is the status the user saw; the change is refused if the request has moved on. */
export const patchRequest = async (
    id: number,
    request: Partial<Request>,
    fromStatus: RequestStatus,
): Promise<PatchRequestResult> => {
    const session = await verifySession();

    if (!session) {
        return {ok: false};
    }

    const response = await fetch(`${API_URL}/requests/${id}?from_status=${fromStatus}`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${session.token}`
        },
        body: JSON.stringify(request)
    });

    if (!response.ok) {
        return {ok: false, reason: await readRefusalReason(response)};
    }

    return {ok: true};
};

/*export const deleteRequest = async (id: number, init?: RequestInit) => {
    const session = await verifySession();

    if (!session) {
        return;
    }

    return await fetch(`${API_URL}/requests/${id}`, {
        method: 'DELETE',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.token}`
        },
        ...init
    });
}*/
