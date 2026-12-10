"use client";

import {useEffect, useRef, useState, type Key, type ReactNode} from "react";
import type {InfiniteParams} from "@/hooks/use-swr-infinite-wrapper";
import {getAPIPageIdentity, useAPIPage, type APIPageGroup} from "@/hooks/use-swr-page-wrapper";
import type {EndpointDefinition, EndpointKey} from "@/types/endpoints";
import type {ResourceItem} from "./resource-list-props";
import {formatPageSummary, PAGE_NUMBER_FORMATTER, ResourcePagination} from "./resource-pagination";
import {ResourceEmptyState, ResourceLoadError, ResourceRefreshError} from "./resource-states";

export type PagedResourceItemsProps<K extends EndpointKey> = {
    /** Names the pager for assistive technology. */
    title: string;
    id?: string;
    endpoint: EndpointDefinition<K>;
    params: InfiniteParams<K>;
    defaults?: InfiniteParams<K>;
    /** Pages through the members of one group instead of the whole list. */
    group?: APIPageGroup;
    defaultPage?: number;
    siblingCount?: number;
    /**
     * Exact result count for endpoints that do not expose X-Total-Count.
     * The count should describe the complete filtered result set.
     */
    totalCount?: number;
    /** Leaves the pager out when everything fits on one page. */
    hideSinglePage?: boolean;
    /** Lays out the items. */
    className?: string;
    loader: ReactNode;
    itemKey: (item: ResourceItem<K>, index: number) => Key;
    renderItem: (item: ResourceItem<K>) => ReactNode;
    /** Replaces the usual empty state for an ungrouped list. */
    emptyState?: ReactNode;
};

/** One page of resources at a time, with the pager under it. */
export function PagedResourceItems<K extends EndpointKey>({
    title,
    id,
    endpoint,
    params,
    defaults,
    group,
    defaultPage = 1,
    siblingCount,
    totalCount: knownTotalCount,
    hideSinglePage = false,
    className,
    loader,
    itemKey,
    renderItem,
    emptyState,
}: PagedResourceItemsProps<K>) {
    const initialPage = Number.isFinite(defaultPage)
        ? Math.max(1, Math.floor(defaultPage))
        : 1;
    const [page, setPage] = useState(initialPage);
    const [inferredTotalCount, setInferredTotalCount] = useState<number>();
    const queryIdentity = getAPIPageIdentity(endpoint, params, defaults);
    const previousQueryIdentity = useRef(queryIdentity);
    const queryChanged = previousQueryIdentity.current !== queryIdentity;
    const activePage = queryChanged ? 1 : page;

    useEffect(() => {
        if (previousQueryIdentity.current === queryIdentity) {
            return;
        }

        previousQueryIdentity.current = queryIdentity;
        setPage(1);
        setInferredTotalCount(undefined);
    }, [queryIdentity]);

    const {
        items,
        totalCount,
        limit,
        offset,
        error,
        mutate,
        isLoading,
        isValidating,
        isEmpty,
        hasNextPage,
    } = useAPIPage(
        endpoint,
        params,
        activePage - 1,
        {defaults, totalCount: knownTotalCount, group, config: {keepPreviousData: false}},
    );

    const discoveredTotalCount = !error
        && !isLoading
        && !isValidating
        && totalCount === undefined
        && items.length < limit
        ? offset + items.length
        : undefined;
    const effectiveTotalCount = totalCount
        ?? (queryChanged ? undefined : inferredTotalCount)
        ?? discoveredTotalCount;
    const baseOffset = offset - (activePage - 1) * limit;
    const pageCount = effectiveTotalCount === undefined
        ? undefined
        : Math.ceil(Math.max(0, effectiveTotalCount - baseOffset) / limit);
    const lastAvailablePage = Math.max(1, pageCount ?? activePage);
    const isClampingPage = !isValidating
        && pageCount !== undefined
        && activePage > lastAvailablePage;

    useEffect(() => {
        if (error || isLoading || isValidating || totalCount !== undefined) {
            return;
        }

        if (discoveredTotalCount !== undefined) {
            if (discoveredTotalCount !== inferredTotalCount) {
                setInferredTotalCount(discoveredTotalCount);
            }
            return;
        }

        const pageNowReachesPastInferredEnd = inferredTotalCount !== undefined
            && items.length >= limit
            && offset + items.length > inferredTotalCount;

        if (pageNowReachesPastInferredEnd) {
            setInferredTotalCount(undefined);
        }
    }, [
        discoveredTotalCount,
        error,
        inferredTotalCount,
        isLoading,
        isValidating,
        items.length,
        limit,
        offset,
        totalCount,
    ]);

    useEffect(() => {
        if (!isValidating && pageCount !== undefined && page > lastAvailablePage) {
            setPage(lastAvailablePage);
        }
    }, [isValidating, lastAvailablePage, page, pageCount]);

    const hasLoadError = Boolean(error && items.length === 0);
    const navigationDisabled = isLoading || isValidating;
    const hasSeveralPages = pageCount === undefined
        ? activePage > 1 || hasNextPage
        : pageCount > 1;
    const showPagination = hideSinglePage
        ? hasSeveralPages
        : effectiveTotalCount !== undefined || hasSeveralPages;

    if (hasLoadError) {
        console.error("Failed to load resources:", error);
        if (!hasSeveralPages) {
            return <ResourceLoadError onRetry={() => void mutate()}/>;
        }
    }

    const summary = isLoading || isClampingPage
        ? `Loading page ${PAGE_NUMBER_FORMATTER.format(Math.min(activePage, lastAvailablePage))}`
        : hasLoadError
            ? pageCount === undefined
                ? `Page ${PAGE_NUMBER_FORMATTER.format(activePage)}`
                : `Page ${PAGE_NUMBER_FORMATTER.format(activePage)} of ${PAGE_NUMBER_FORMATTER.format(pageCount)}`
            : effectiveTotalCount === 0
                ? "0 results"
                : items.length === 0
                    ? "No results on this page"
                    : formatPageSummary(offset + 1, offset + items.length, effectiveTotalCount);

    const goToPage = (nextPage: number) => {
        if (navigationDisabled) {
            return;
        }

        const normalizedPage = Math.max(1, nextPage);
        setPage(pageCount === undefined
            ? normalizedPage
            : Math.min(normalizedPage, lastAvailablePage));
    };

    return (
        <div className="flex min-w-0 flex-col gap-4">
            {hasLoadError ? (
                <ResourceLoadError onRetry={() => void mutate()}/>
            ) : (
                <div
                    id={id === undefined ? undefined : `${id}-page-${activePage}`}
                    aria-busy={isLoading || isValidating || isClampingPage}
                    className={className}
                >
                    {isLoading || isClampingPage
                        ? loader
                        // The list roles sit on layout-free wrappers, so the cards stay the grid or flex items.
                        : <div role="list" className="contents">
                            {items.map((item, index) => (
                                <div key={itemKey(item, offset + index)} role="listitem" className="contents">
                                    {renderItem(item)}
                                </div>
                            ))}
                        </div>}
                </div>
            )}

            {/* A group that has just lost its last member says nothing until the groups reload. */}
            {!hasLoadError && !group && isEmpty && !isClampingPage && (emptyState ?? <ResourceEmptyState/>)}

            {error && !hasLoadError && <ResourceRefreshError onRetry={() => void mutate()}/>}

            {showPagination && (
                <ResourcePagination
                    label={title}
                    page={activePage}
                    pageCount={pageCount}
                    hasNextPage={hasNextPage}
                    summary={summary}
                    disabled={navigationDisabled}
                    siblingCount={siblingCount}
                    onChange={goToPage}
                />
            )}
        </div>
    );
}
