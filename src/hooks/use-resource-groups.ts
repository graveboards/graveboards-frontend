"use client";

import useSWR from "swr";
import {useAuth} from "@/context/auth-context";
import {buildAPIPageUrl, resolveInfiniteParams, type InfiniteParams} from "./use-swr-infinite-wrapper";
import {API_URL} from "@/lib/constants";
import type {EndpointDefinition, EndpointKey, EndpointSpecification} from "@/types/endpoints";

export type ResourceGroupSummary = {key: string | null; label: string; rank: number | null; count: number};
export type ResourceGroupsPage = {
    groups: ResourceGroupSummary[];
    total_groups: number;
    total_items: number;
    reference: string;
    time_zone: string;
};
export type GroupingRequest = {id: string; timeZone: string; reference: string};
export const GROUPS_PAGE_SIZE = 10;

export function buildResourceGroupUrl<K extends EndpointKey>(
    endpoint: EndpointDefinition<K>, params: InfiniteParams<K>, grouping: GroupingRequest,
    page: number, groupKey?: string | null,
): string {
    const resolved = resolveInfiniteParams(endpoint, params);
    // An ordinary list offset must not omit resources from the grouped result set.
    const pagination = groupKey === undefined
        ? {...resolved, baseOffset: 0, limit: GROUPS_PAGE_SIZE, include: undefined}
        : {...resolved, baseOffset: 0};
    const url = buildAPIPageUrl(API_URL, endpoint, pagination, page);
    const query = new URLSearchParams({
        group_by: grouping.id, group_timezone: grouping.timeZone, group_reference: grouping.reference,
    });
    if (groupKey !== undefined) query.set("group_key", JSON.stringify(groupKey));
    return `${url}&${query}`;
}

async function fetchGroups(url: string): Promise<ResourceGroupsPage> {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Request failed: ${response.status}`);
    return response.json();
}

async function fetchGroupItems<K extends EndpointKey>(url: string) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Request failed: ${response.status}`);
    const count = response.headers.get("x-total-count");
    return {
        items: await response.json() as EndpointSpecification[K]["page"],
        totalCount: count === null ? undefined : Number(count),
    };
}

export function useResourceGroups<K extends EndpointKey>(
    endpoint: EndpointDefinition<K>, params: InfiniteParams<K>, grouping: GroupingRequest, page: number,
) {
    const {user, isLoading} = useAuth();
    const url = buildResourceGroupUrl(endpoint, params, grouping, page);
    return useSWR(isLoading ? null : ["resource-groups", user?.id ?? null, url],
        () => fetchGroups(url), {keepPreviousData: false});
}

export function useResourceGroupItems<K extends EndpointKey>(
    endpoint: EndpointDefinition<K>, params: InfiniteParams<K>, grouping: GroupingRequest,
    page: number, groupKey: string | null,
) {
    const {user, isLoading} = useAuth();
    const url = buildResourceGroupUrl(endpoint, params, grouping, page, groupKey);
    return useSWR(isLoading ? null : ["resource-group-items", user?.id ?? null, url],
        () => fetchGroupItems<K>(url), {keepPreviousData: false});
}
