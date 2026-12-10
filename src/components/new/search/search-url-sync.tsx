"use client";

import {useEffect, useRef} from "react";
import {useRouter, useSearchParams} from "next/navigation";
import {searchListId, useSearch} from "@/context/search/search-context";
import {writeListState} from "@/lib/list-state";
import {getSearchPath, isSearchScope, readSearchFilters, serializeFilters} from "@/lib/search-url";
import type {SearchQueryScope} from "@/types/search";

/**
 * Keeps the search URL and the applied search filters in step, so a search can be shared.
 * Filters in the URL replace the applied ones; a URL without filters shows the remembered ones.
 */
const SearchUrlSync = ({scope}: {scope: SearchQueryScope}) => {
    const {replace} = useRouter();
    const searchParams = useSearchParams();
    const {filterQueries, search} = useSearch();
    const {conditions, setConditions} = filterQueries[scope];

    const stateKey = `${scope}|${serializeFilters(conditions)}`;
    const handledUrlKey = useRef<string | null>(null);
    const previousStateKey = useRef(stateKey);
    const requestedScope = searchParams.get("scope");
    // After Back or Forward to another scope, the URL is ahead of the page's scope until the page re-renders;
    // syncing then would write this scope's filters over the other scope's URL.
    const isUrlForThisScope = (isSearchScope(requestedScope) ? requestedScope : "beatmapsets") === scope;

    // The URL changed: apply the filters it names.
    useEffect(() => {
        if (!isUrlForThisScope) return;

        const urlFilters = readSearchFilters(searchParams, scope);
        const urlKey = `${scope}|${urlFilters === null ? "" : serializeFilters(urlFilters)}|${urlFilters === null}`;

        if (handledUrlKey.current === urlKey) return;
        handledUrlKey.current = urlKey;

        if (urlFilters === null) {
            if (conditions.length > 0) {
                replace(getSearchPath({scope, q: searchParams.get("q"), conditions}), {scroll: false});
            }
            return;
        }

        if (serializeFilters(urlFilters) !== serializeFilters(conditions)) {
            // On a fresh page load the remembered filters are read right after this runs, so they are saved first,
            // and applied once that read is done; applied now, the list would save its still-empty filters over them.
            writeListState(searchListId(scope), {conditions: urlFilters.length > 0 ? urlFilters : undefined});
            queueMicrotask(() => setConditions(urlFilters));
        }
    }, [conditions, isUrlForThisScope, replace, scope, searchParams, setConditions]);

    // The applied filters changed: write them into the URL.
    useEffect(() => {
        if (!isUrlForThisScope || previousStateKey.current === stateKey) return;
        const scopeChanged = !previousStateKey.current.startsWith(`${scope}|`);
        previousStateKey.current = stateKey;

        // A scope change comes from the URL, which the effect above already reconciles; written here, the search
        // text could still be the previous scope's.
        if (scopeChanged) return;

        const urlFilters = readSearchFilters(searchParams, scope) ?? [];

        if (serializeFilters(urlFilters) !== serializeFilters(conditions)) {
            // The applied search text, not the URL's: applying filters can also apply text that was still being
            // typed, and the search bar's navigation for it has not reached the URL yet.
            replace(getSearchPath({scope, q: search, conditions}), {scroll: false});
        }
    }, [conditions, isUrlForThisScope, replace, scope, search, searchParams, stateKey]);

    return null;
};

export default SearchUrlSync;
