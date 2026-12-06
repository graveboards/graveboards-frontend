"use client";

import {useCallback, useEffect, useRef, useState, type SetStateAction} from "react";
import {resolveInfiniteParams, type InfiniteParams} from "@/hooks/use-swr-infinite-wrapper";
import type {EndpointDefinition, EndpointKey, EndpointSpecification} from "@/types/endpoints";
import type {Order} from "@/types/sorting";
import {getGroupingOptions, resolveGrouping, type ResourceGrouping} from "@/components/new/resource-controls/grouping";
import {filterGroups, type FilterGroup} from "@/components/new/resource-controls/fields";
import {readListState, writeListState} from "@/lib/list-state";
import {buildResourceFilters, createFilterDraft, sameFilter, type DraftFilterCondition, type FilterCondition} from "@/components/new/resource-controls/filter-state";

export type SortingLayer = {field: string; order?: Order; isDefault?: boolean};

type QueryState = {
    scopeKey: string;
    search: string;
    conditions: FilterCondition[];
    filterDraft: DraftFilterCondition[];
    sorting: SortingLayer[];
    grouping: ResourceGrouping;
};

export function useResourceListQuery<K extends EndpointKey>(
    endpoint: EndpointDefinition<K>,
    params: InfiniteParams<K>,
    defaults?: InfiniteParams<K>,
    /** Remembers the user's filters, sorting and grouping in this browser under this id. */
    persistId?: string,
) {
    const resolved = resolveInfiniteParams(endpoint, params, defaults);
    const scopeKey = JSON.stringify([endpoint.key, resolved.search, resolved.filters, resolved.sorting]);
    const initial: QueryState = {
        scopeKey,
        search: resolved.search ?? "",
        conditions: [],
        filterDraft: [],
        sorting: resolved.sorting ?? [],
        grouping: null,
    };
    const [stored, setState] = useState(initial);
    // Reset before rendering children when the caller changes the list's scope.
    // Equivalent inline params objects do not reset the user's controls.
    // Grouping is a view choice, so a new search or filter scope keeps it.
    const state = stored.scopeKey === scopeKey ? stored : {...initial, grouping: stored.grouping};
    if (stored.scopeKey !== scopeKey) setState(state);
    const loaded = useRef(false);
    const changed = useRef(false);

    // Read after mounting, so the first render matches what the server rendered.
    useEffect(() => {
        const remembered = readListState(persistId);
        loaded.current = true;
        if (!remembered.conditions && !remembered.sorting && remembered.grouping === undefined) return;

        setState(previous => ({
            ...previous,
            ...remembered.conditions && {conditions: remembered.conditions, filterDraft: createFilterDraft(remembered.conditions)},
            ...remembered.sorting && {sorting: remembered.sorting},
            ...remembered.grouping !== undefined && {grouping: remembered.grouping},
        }));
    }, [persistId]);

    // Only what the user did is remembered; a scope that resets the controls leaves it as it was.
    const initialSorting = JSON.stringify(initial.sorting);
    useEffect(() => {
        if (!loaded.current || !changed.current) return;
        changed.current = false;
        writeListState(persistId, {
            conditions: stored.conditions.length > 0 ? stored.conditions : undefined,
            sorting: JSON.stringify(stored.sorting) === initialSorting ? undefined : stored.sorting,
            grouping: stored.grouping ?? undefined,
        });
    }, [persistId, stored.conditions, stored.sorting, stored.grouping, initialSorting]);

    const groupingOptions = getGroupingOptions(endpoint.key, resolved.filters);
    const selectedGrouping = resolveGrouping(groupingOptions, state.grouping);

    const setSearch = useCallback((search: SetStateAction<string>) => {
        setState(previous => ({...previous, search: typeof search === "function" ? search(previous.search) : search}));
    }, []);
    const setConditions = useCallback((conditions: FilterCondition[]) => {
        changed.current = true;
        setState(previous => ({...previous, conditions, filterDraft: createFilterDraft(conditions)}));
    }, []);
    const setFilterDraft = useCallback((draft: SetStateAction<DraftFilterCondition[]>) => {
        setState(previous => ({...previous, filterDraft: typeof draft === "function" ? draft(previous.filterDraft) : draft}));
    }, []);
    const removeFilterCondition = useCallback((condition: FilterCondition) => {
        // Removing a chip applies only that removal, preserving other pending edits.
        changed.current = true;
        setState(previous => ({
            ...previous,
            conditions: previous.conditions.filter(filter => !sameFilter(filter, condition)),
            filterDraft: previous.filterDraft.filter(filter => !sameFilter(filter, condition)),
        }));
    }, []);
    const setSorting = useCallback((sorting: SortingLayer[]) => {
        changed.current = true;
        setState(previous => ({...previous, sorting}));
    }, []);
    // A selection the current scope no longer offers is ignored when read, see selectedGrouping.
    const setGrouping = useCallback((grouping: ResourceGrouping) => {
        changed.current = true;
        setState(previous => ({...previous, grouping}));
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
        grouping: selectedGrouping?.id ?? null,
        groupingOptions,
        selectedGrouping,
        setSearch,
        setConditions,
        setFilterDraft,
        removeFilterCondition,
        setSorting,
        setGrouping,
        scopeFilters: resolved.filters,
        requestParams,
        hasUserFilters: state.conditions.length > 0 || state.search !== (resolved.search ?? ""),
    };
}
