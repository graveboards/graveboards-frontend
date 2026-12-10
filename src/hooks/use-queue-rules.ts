"use client";

import {useMemo} from "react";
import useSWR, {mutate} from "swr";
import {API_URL} from "@/lib/constants";
import {useAuth} from "@/context/auth-context";
import type {QueueRule} from "@/types/rule";

const CACHE_KEY = "queue-rules";

interface QueueRulesFetchEntry {
    rules: QueueRule[];
    error: boolean;
}

const fetchRules = async ([, ...ids]: [string, ...number[]]) => {
    const entries = await Promise.all(ids.map(async id => {
        try {
            const response = await fetch(`${API_URL}/queues/${id}/rules`);
            if (!response.ok) {
                return [id, {rules: [], error: true}] as const;
            }
            const list = await response.json() as QueueRule[];
            return [id, {rules: list, error: false}] as const;
        } catch {
            return [id, {rules: [], error: true}] as const;
        }
    }));

    return Object.fromEntries(entries) as Record<number, QueueRulesFetchEntry>;
};

export const useQueuesRules = (queueIds: number[]) => {
    const {isAuthenticated, isLoading: authLoading} = useAuth();
    const ids = useMemo(() => [...new Set(queueIds)].sort((a, b) => a - b), [queueIds]);
    const {data, isLoading} = useSWR(
        isAuthenticated && !authLoading && ids.length ? [CACHE_KEY, ...ids] as [string, ...number[]] : null,
        fetchRules,
    );

    const rules = useMemo(
        () => Object.fromEntries(ids.map(id => [id, data?.[id]?.rules ?? []])) as Record<number, QueueRule[]>,
        [ids, data],
    );
    const errors = useMemo(
        () => Object.fromEntries(ids.map(id => [id, Boolean(data?.[id]?.error)])) as Record<number, boolean>,
        [ids, data],
    );
    const loaded = useMemo(
        () => Object.fromEntries(ids.map(id => [id, Boolean(data && id in data)])) as Record<number, boolean>,
        [ids, data],
    );

    return {rules, errors, loaded, isLoading};
};

export const useQueueRules = (queueId: number) => {
    const ids = useMemo(() => [queueId], [queueId]);
    const {rules, errors, loaded, isLoading} = useQueuesRules(ids);

    return {rules: rules[queueId] ?? [], error: errors[queueId] ?? false, loaded: loaded[queueId] ?? false, isLoading};
};

/** What a requester is shown: rules that are switched on and not private. */
export const visibleRules = (rules: QueueRule[]) => rules.filter(rule => rule.is_active && rule.is_public);

export type SaveQueueRulesResult =
    | {ok: true; rules: QueueRule[]}
    | {ok: false; message: string};

/** Replaces every rule of the queue, then refreshes each cached list that holds it. */
export const saveQueueRules = async (queueId: number, rules: QueueRule[]): Promise<SaveQueueRulesResult> => {
    const body = {
        rules: rules.map(({type, config, is_active, is_public}) => ({type, config, is_active, is_public})),
    };

    let response: Response;

    try {
        response = await fetch(`${API_URL}/queues/${queueId}/rules`, {
            method: "PUT",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify(body),
        });
    } catch {
        return {ok: false, message: "Could not reach the server."};
    }

    if (!response.ok) {
        const problem = await response.json().catch(() => null) as {detail?: unknown} | null;
        const detail = typeof problem?.detail === "string" ? problem.detail : null;
        const message = response.status === 409
            ? "Two rules are the same. Remove one of them."
            : response.status === 403
                ? "Only the queue owner can change its rules."
                : detail ?? "Could not save the rules.";

        return {ok: false, message};
    }

    const saved = await response.json() as QueueRule[];

    // With no data passed, SWR keeps what it shows and fetches again.
    await mutate(key => Array.isArray(key) && key[0] === CACHE_KEY && key.includes(queueId));

    return {ok: true, rules: saved};
};
