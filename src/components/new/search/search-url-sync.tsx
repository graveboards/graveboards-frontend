"use client";

import {useEffect, useRef} from "react";
import {useRouter, useSearchParams} from "next/navigation";
import {searchListId, useSearch} from "@/context/search/search-context";
import {writeListState} from "@/lib/list-state";
import {getSearchPath, readSearchFilters, serializeFilters} from "@/lib/search-url";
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

    // The URL changed: apply the filters it names.
    useEffect(() => {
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
    }, [conditions, replace, scope, searchParams, setConditions]);

    // The applied filters changed: write them into the URL.
    useEffect(() => {
        if (previousStateKey.current === stateKey) return;
        previousStateKey.current = stateKey;

        const urlFilters = readSearchFilters(searchParams, scope) ?? [];

        if (serializeFilters(urlFilters) !== serializeFilters(conditions)) {
            // The applied search text, not the URL's: applying filters can also apply text that was still being
            // typed, and the search bar's navigation for it has not reached the URL yet.
            replace(getSearchPath({scope, q: search, conditions}), {scroll: false});
        }
    }, [conditions, replace, scope, search, searchParams, stateKey]);

    return null;
};

export default SearchUrlSync;
