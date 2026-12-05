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

export interface RequestSubmission {
    task_id: string;
}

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


export const postRequest = async (request: PostRequest) => {
    const session = await verifySession();

    if (!session) {
        return;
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
        return null;
    }

    // Task IDs are 63-bit hashes, which JSON.parse would round, so read the digits as text.
    const taskId = (await response.text()).match(/"task_id"\s*:\s*"?(\d+)/)?.[1];

    return taskId ? {task_id: taskId} satisfies RequestSubmission : null;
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

/** `fromStatus` is the status the user saw; the change is refused if the request has moved on. */
export const patchRequest = async (id: number, request: Partial<Request>, fromStatus: RequestStatus) => {
    const session = await verifySession();

    if (!session) {
        return;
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
        return null;
    }

    return await response.json();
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
