"use client";

import {useCallback, useState, type SetStateAction} from "react";
import {resolveInfiniteParams, type InfiniteParams} from "@/hooks/use-swr-infinite-wrapper";
import type {EndpointDefinition, EndpointKey, EndpointSpecification} from "@/types/endpoints";
import type {Order} from "@/types/sorting";
import {filterGroups, type FilterGroup} from "@/components/new/resource-controls/fields";
import {buildResourceFilters, createFilterDraft, sameFilter, type DraftFilterCondition, type FilterCondition} from "@/components/new/resource-controls/filter-state";

export type SortingLayer = {field: string; order?: Order; isDefault?: boolean};

type QueryState = {
    scopeKey: string;
    search: string;
    conditions: FilterCondition[];
    filterDraft: DraftFilterCondition[];
    sorting: SortingLayer[];
};

export function useResourceListQuery<K extends EndpointKey>(
    endpoint: EndpointDefinition<K>,
    params: InfiniteParams<K>,
    defaults?: InfiniteParams<K>,
) {
    const resolved = resolveInfiniteParams(endpoint, params, defaults);
    const scopeKey = JSON.stringify([endpoint.key, resolved.search, resolved.filters, resolved.sorting]);
    const initial: QueryState = {
        scopeKey,
        search: resolved.search ?? "",
        conditions: [],
        filterDraft: [],
        sorting: resolved.sorting ?? [],
    };
    const [stored, setState] = useState(initial);
    // Reset before rendering children when the caller changes the list's scope.
    // Equivalent inline params objects do not reset the user's controls.
    const state = stored.scopeKey === scopeKey ? stored : initial;
    if (stored.scopeKey !== scopeKey) setState(initial);

    const setSearch = useCallback((search: SetStateAction<string>) => {
        setState(previous => ({...previous, search: typeof search === "function" ? search(previous.search) : search}));
    }, []);
    const setConditions = useCallback((conditions: FilterCondition[]) => {
        setState(previous => ({...previous, conditions, filterDraft: createFilterDraft(conditions)}));
    }, []);
    const setFilterDraft = useCallback((draft: SetStateAction<DraftFilterCondition[]>) => {
        setState(previous => ({...previous, filterDraft: typeof draft === "function" ? draft(previous.filterDraft) : draft}));
    }, []);
    const removeFilterCondition = useCallback((condition: FilterCondition) => {
        // Removing a chip applies only that removal, preserving other pending edits.
        setState(previous => ({
            ...previous,
            conditions: previous.conditions.filter(filter => !sameFilter(filter, condition)),
            filterDraft: previous.filterDraft.filter(filter => !sameFilter(filter, condition)),
        }));
    }, []);
    const setSorting = useCallback((sorting: SortingLayer[]) => {
        setState(previous => ({...previous, sorting}));
    }, []);

    const groups: readonly FilterGroup[] = filterGroups[endpoint.key];
    const fields = groups.flatMap(group => group.fields);
    const requestParams: InfiniteParams<K> = {
        ...params,
        limit: resolved.limit,
        include: resolved.include,
        search: state.search,
        filters: buildResourceFilters(resolved.filters, state.conditions, fields),
        // UI options are checked against each endpoint in the registry; incoming layers are preserved.
        sorting: state.sorting.map(({field, order}) => ({field, order})) as EndpointSpecification[K]["sorting"],
    };

    return {
        ...state,
        setSearch,
        setConditions,
        setFilterDraft,
        removeFilterCondition,
        setSorting,
        scopeFilters: resolved.filters,
        requestParams,
        hasUserFilters: state.conditions.length > 0 || state.search !== (resolved.search ?? ""),
    };
}
