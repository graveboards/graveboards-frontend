"use client";

import {useMemo} from "react";
import useSWR from "swr";
import {API_URL} from "@/lib/constants";
import {useAuth} from "@/context/auth-context";
import type {QueueRule} from "@/types/rule";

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
        isAuthenticated && !authLoading && ids.length ? ["queue-rules", ...ids] as [string, ...number[]] : null,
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

export const visibleRules = (rules: QueueRule[]) => rules.filter(rule => rule.is_active && rule.is_public);
