"use client";

import React, {FC, useCallback, useEffect, useRef, useState} from 'react';
import {Button} from "@/components/ui/button";
import {MdFilterList, MdSearch} from "react-icons/md";
import {usePathname, useRouter, useSearchParams} from "next/navigation";
import {useSearch} from "@/context/search/search-context";
import {ResourceFilters, ResourceFilterChips} from "@/components/new/resource-controls/resource-filters";
import type {SearchQueryScope} from "@/types/search";
import {cn} from "@/lib/utils";
import {getSearchPath} from "@/lib/search-url";
import type {FilterCondition} from "@/components/new/resource-controls/filter-state";

const SEARCH_DEBOUNCE_MS = 500;

const SearchBar: FC = () => {
    const {setSearch, filterQueries, registerCancelPendingSearch} = useSearch();

    const {replace} = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const q = searchParams.get("q") ?? "";
    const scope = searchParams.get("scope") || "beatmapsets";
    const filterQuery = filterQueries[scope as SearchQueryScope] ?? filterQueries.beatmapsets;

    const [value, setValue] = useState(q);

    const inputRef = useRef<HTMLInputElement>(null);
    const debounceTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const pushedQueryRef = useRef(q);
    const lastPathnameRef = useRef(pathname);
    const isSelfSearchNavRef = useRef(false);
    const routeRef = useRef({pathname, q, scope});
    routeRef.current = {pathname, q, scope};

    const cancelPendingSearch = useCallback(() => {
        if (debounceTimeoutRef.current !== null) {
            clearTimeout(debounceTimeoutRef.current);
            debounceTimeoutRef.current = null;
        }
    }, []);

    useEffect(() => {
        registerCancelPendingSearch(cancelPendingSearch);
        return () => registerCancelPendingSearch(null);
    }, [cancelPendingSearch, registerCancelPendingSearch]);

    // Cancel any pending debounced search as soon as navigation starts so a slow route transition cannot be superseded.
    useEffect(() => {
        const handleDocumentClick = (event: MouseEvent) => {
            if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
                return;
            }
            const target = event.target;
            const anchor = target instanceof Element ? target.closest<HTMLAnchorElement>("a[href]") : null;
            if (!anchor || anchor.hasAttribute("download")) return;
            if (anchor.target && anchor.target !== "_self") return;

            const rawHref = anchor.getAttribute("href");
            if (!rawHref || rawHref.startsWith("#")) return;

            try {
                const url = new URL(anchor.href, window.location.href);
                if (url.origin === window.location.origin && url.pathname === window.location.pathname && url.search === window.location.search) {
                    return;
                }
            } catch {
                return;
            }

            cancelPendingSearch();
        };

        const handlePopState = () => {
            cancelPendingSearch();
        };

        document.addEventListener("click", handleDocumentClick, true);
        window.addEventListener("popstate", handlePopState);

        return () => {
            document.removeEventListener("click", handleDocumentClick, true);
            window.removeEventListener("popstate", handlePopState);
            cancelPendingSearch();
        };
    }, [cancelPendingSearch]);

    useEffect(() => {
        const pathnameChanged = pathname !== lastPathnameRef.current;
        lastPathnameRef.current = pathname;
        const isSelfNav = isSelfSearchNavRef.current;
        isSelfSearchNavRef.current = false;

        if (q !== pushedQueryRef.current || (pathnameChanged && !isSelfNav)) {
            cancelPendingSearch();
            pushedQueryRef.current = q;
            setValue((prev) => prev === q ? prev : q);
        }

        setSearch(q);
    }, [cancelPendingSearch, pathname, q, setSearch]);

    const openSearch = (
        query: string,
        currentScope: string,
        currentPathname: string,
        conditions: readonly FilterCondition[] = filterQuery.conditions,
    ) => {
        pushedQueryRef.current = query;
        isSelfSearchNavRef.current = currentPathname !== "/search";

        replace(getSearchPath({scope: currentScope as SearchQueryScope, q: query, conditions}), {scroll: false});
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const nextValue = e.target.value;
        setValue(nextValue);
        cancelPendingSearch();

        debounceTimeoutRef.current = setTimeout(() => {
            debounceTimeoutRef.current = null;
            const {pathname: currentPathname, q: currentQ, scope: currentScope} = routeRef.current;

            setSearch(nextValue);

            if (nextValue === currentQ && nextValue === pushedQueryRef.current) {
                return;
            }

            if (currentPathname !== "/search" && nextValue.trim().length === 0) {
                return;
            }

            openSearch(nextValue, currentScope, currentPathname);
        }, SEARCH_DEBOUNCE_MS);
    };

    const applyFilters: typeof filterQuery.setConditions = conditions => {
        filterQuery.setConditions(conditions);

        // Show the results, including text whose debounce has not fired yet.
        if (pathname !== "/search" || value !== q) {
            cancelPendingSearch();
            setSearch(value);
            openSearch(value, scope, pathname, conditions);
        }
    };

    return (
        <div role="search" className="relative flex h-12 min-w-0 flex-1 items-center rounded-full">
            <div className="absolute">
                <Button type="button" rounded="full" variant="clear" aria-label="Focus search"
                        onClick={() => inputRef.current?.focus()} className="px-2.5 ml-1 text-xl">
                    <MdSearch aria-hidden="true"/>
                </Button>
            </div>
            <input
                ref={inputRef}
                value={value}
                onChange={handleChange}
                // A search input clears itself on Escape, which would also clear the results; keep the text instead.
                onKeyDown={(event) => {
                    if (event.key === "Escape") event.preventDefault();
                }}
                type="search"
                aria-label="Search"
                className="h-full w-0 min-w-0 flex-1 rounded-full px-12 [&::-webkit-search-cancel-button]:appearance-none caret-primary-500 outline-tertiary-400 dark:outline-hidden border-2 border-tertiary-200 dark:border-0 bg-white dark:bg-tertiary-900 dark:focus:bg-tertiary-800 transition-colors"
                placeholder="Type to search..."
            />
            <div className="absolute right-0">
                <ResourceFilters
                    key={filterQuery.endpointKey}
                    endpointKey={filterQuery.endpointKey}
                    scope={filterQuery.scopeFilters}
                    conditions={filterQuery.conditions}
                    draft={filterQuery.filterDraft}
                    onDraftChange={filterQuery.setFilterDraft}
                    onApply={applyFilters}
                    trigger={
                        <Button type="button" rounded="full" variant="clear"
                                className={cn("px-2.5 mr-1 text-xl", filterQuery.conditions.length > 0 && "text-primary-500 dark:text-primary-400")}
                                aria-label={`Search filters${filterQuery.conditions.length ? ` (${filterQuery.conditions.length} applied)` : ""}`}
                                title="Search filters">
                            <MdFilterList aria-hidden="true"/>
                        </Button>
                    }
                />
            </div>
        </div>
    );
}

export default SearchBar;

export const SearchFilterChips = () => {
    const pathname = usePathname();
    const {filterQueries} = useSearch();
    const searchParams = useSearchParams();
    if (pathname !== "/search") return null;
    const scope = searchParams.get("scope") || "beatmapsets";
    const filterQuery = filterQueries[scope as SearchQueryScope] ?? filterQueries.beatmapsets;

    return (
        <ResourceFilterChips endpointKey={filterQuery.endpointKey} conditions={filterQuery.filterDraft}
            appliedConditions={filterQuery.conditions} onRemove={filterQuery.removeFilterCondition}/>
    );
};
