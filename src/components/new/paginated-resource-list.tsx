"use client";

import {useResourceListQuery} from "@/hooks/use-resource-list-query";
import {ResourceFilters, ResourceFilterChips} from "./resource-controls/resource-filters";
import {ResourceSorting} from "./resource-controls/resource-sorting";
import {ResourceGroupingControl} from "./resource-controls/resource-grouping";
import {ServerGroupedResources} from "./resource-controls/server-grouped-resources";

import React, {
    ComponentPropsWithoutRef,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import {MdChevronLeft, MdChevronRight, MdMoreHoriz} from "react-icons/md";
import {ControlsDivider, Layout, LayoutSwitch, Search} from "@/components/new/infinite-resource-list";
import {
    InfiniteParams,
    useAPIInfinite,
} from "@/hooks/use-swr-infinite-wrapper";
import {getAPIPageIdentity, useAPIPage} from "@/hooks/use-swr-page-wrapper";
import {cn} from "@/lib/utils";
import {EndpointDefinition, EndpointKey, EndpointSpecification} from "@/types/endpoints";
import {Button} from "@/components/ui/button";

type ItemOf<K extends EndpointKey> = EndpointSpecification[K]["page"][number];

export type ResourceListNavigation =
    | {
        mode?: "pagination";
        defaultPage?: number;
        siblingCount?: number;
        /**
         * Exact result count for endpoints that do not expose X-Total-Count.
         * The count should describe the complete filtered result set.
         */
        totalCount?: number;
    }
    | {
        mode: "carousel";
        /**
         * Distance moved by an arrow. The default advances by nearly one viewport.
         */
        scrollAmount?: "viewport" | number;
    };

type Props<K extends EndpointKey> = {
    title: string;
    id: string;

    endpoint: EndpointDefinition<K>;
    params?: InfiniteParams<K>;
    defaults?: InfiniteParams<K>;
    navigation?: ResourceListNavigation;
    defaultLayout?: Layout;

    showControls?: boolean;
    showLayoutSwitch?: boolean;
    showSearch?: boolean;
    showFilters?: boolean;
    showSorting?: boolean;
    showGrouping?: boolean;
    editMode?: boolean;
    /** Page-level buttons shown after the list controls. */
    actions?: React.ReactNode;

    loader: (view: Layout) => React.ReactNode;
    /**
     * Return a stable resource identity. Carousel mode also uses it to de-duplicate
     * resources when offset pages shift.
     */
    itemKey: (item: ItemOf<K>, index: number) => React.Key;
    renderItem: (item: ItemOf<K>, view: Layout, editMode?: boolean) => React.ReactNode;
    emptyState?: React.ReactNode;

    classNames?: {
        list?: string;
        carouselItem?: string;
    };
} & Omit<ComponentPropsWithoutRef<"section">, "id" | "title">;

type SharedBodyProps<K extends EndpointKey> = {
    id: string;
    title: string;
    endpoint: EndpointDefinition<K>;
    params: InfiniteParams<K>;
    defaults?: InfiniteParams<K>;
    loader: Props<K>["loader"];
    itemKey: Props<K>["itemKey"];
    renderItem: Props<K>["renderItem"];
    emptyState?: Props<K>["emptyState"];
    classNames?: Props<K>["classNames"];
    editMode: boolean;
};

type PageToken = number | "start-ellipsis" | "end-ellipsis";

const PAGE_NUMBER_FORMATTER = new Intl.NumberFormat("en-US");
const SCROLL_EDGE_TOLERANCE_PX = 2;

const range = (start: number, end: number): number[] => (
    Array.from({length: Math.max(0, end - start + 1)}, (_, index) => start + index)
);

const getPageTokens = (currentPage: number, pageCount: number, siblingCount: number): PageToken[] => {
    const safeSiblingCount = Number.isFinite(siblingCount)
        ? Math.max(0, Math.floor(siblingCount))
        : 1;
    const visibleSlotCount = safeSiblingCount * 2 + 5;

    if (pageCount <= visibleSlotCount) {
        return range(1, pageCount);
    }

    const leftSibling = Math.max(currentPage - safeSiblingCount, 1);
    const rightSibling = Math.min(currentPage + safeSiblingCount, pageCount);
    const showLeftEllipsis = leftSibling > 2;
    const showRightEllipsis = rightSibling < pageCount - 1;

    if (!showLeftEllipsis && showRightEllipsis) {
        const leftPageCount = 3 + safeSiblingCount * 2;
        return [...range(1, leftPageCount), "end-ellipsis", pageCount];
    }

    if (showLeftEllipsis && !showRightEllipsis) {
        const rightPageCount = 3 + safeSiblingCount * 2;
        return [1, "start-ellipsis", ...range(pageCount - rightPageCount + 1, pageCount)];
    }

    return [
        1,
        "start-ellipsis",
        ...range(leftSibling, rightSibling),
        "end-ellipsis",
        pageCount,
    ];
};

const EmptyState = () => (
    <div className="flex flex-col items-center justify-center py-12">
        <p className="text-center text-2xl font-semibold text-tertiary-400">
            No results found
        </p>
        <p className="text-center text-md text-muted-foreground text-tertiary-600">
            Try adjusting your search criteria or filters.
        </p>
    </div>
);

const ErrorState = () => (
    <div role="alert" className="py-12 text-center text-2xl font-semibold text-red-500">
        Failed to load resources. Try adjusting your filters or retry shortly.
    </div>
);

const pageListClassName = (layout: Layout, className?: string) => cn(
    "gap-4 overflow-visible",
    layout === Layout.Grid
        ? "resource-grid"
        : "flex flex-col",
    className,
);

function NumberedResourceList<K extends EndpointKey>({
    id,
    title,
    endpoint,
    params,
    defaults,
    navigation,
    layout,
    loader,
    itemKey,
    renderItem,
    emptyState,
    classNames,
    editMode,
}: SharedBodyProps<K> & {
    navigation: Extract<ResourceListNavigation, {mode?: "pagination"}>;
    layout: Layout;
}) {
    const requestedDefaultPage = navigation.defaultPage ?? 1;
    const initialPage = Number.isFinite(requestedDefaultPage)
        ? Math.max(1, Math.floor(requestedDefaultPage))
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
        defaults,
        navigation.totalCount,
        {keepPreviousData: false},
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

    if (error && items.length === 0) {
        console.error("PaginatedResourceList error:", error);
        return <ErrorState/>;
    }

    const hasRefreshError = Boolean(error && items.length > 0);
    const canGoPrevious = activePage > 1;
    const canGoNext = pageCount === undefined
        ? hasNextPage
        : activePage < pageCount;
    const navigationDisabled = isLoading || isValidating;
    const showPagination = effectiveTotalCount !== undefined || canGoPrevious || canGoNext;
    const pageTokens = pageCount === undefined
        ? []
        : getPageTokens(activePage, pageCount, navigation.siblingCount ?? 1);
    const firstVisibleResult = items.length > 0 ? offset + 1 : 0;
    const lastVisibleResult = offset + items.length;
    const resultSummary = isLoading || isClampingPage
        ? `Loading page ${PAGE_NUMBER_FORMATTER.format(Math.min(activePage, lastAvailablePage))}`
        : effectiveTotalCount === 0
            ? "0 results"
            : items.length === 0
                ? "No results on this page"
                : effectiveTotalCount === undefined
                    ? `Showing ${PAGE_NUMBER_FORMATTER.format(firstVisibleResult)}-${PAGE_NUMBER_FORMATTER.format(lastVisibleResult)}`
                    : `Showing ${PAGE_NUMBER_FORMATTER.format(firstVisibleResult)}-${PAGE_NUMBER_FORMATTER.format(lastVisibleResult)} of ${PAGE_NUMBER_FORMATTER.format(effectiveTotalCount)}`;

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
        <div className="flex flex-col gap-4">
            <div
                id={`${id}-page-${activePage}`}
                aria-busy={isLoading || isValidating || isClampingPage}
                className={pageListClassName(layout, classNames?.list)}
            >
                {isLoading || isClampingPage
                    ? loader(layout)
                    : (
                        <div role="list" className="contents">
                            {items.map((item, index) => (
                                <div key={itemKey(item, offset + index)} role="listitem" className="contents">
                                    {renderItem(item, layout, editMode)}
                                </div>
                            ))}
                        </div>
                    )}
            </div>

            {isEmpty && !isClampingPage && (emptyState ?? <EmptyState/>)}

            {hasRefreshError && (
                <div
                    role="alert"
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-tertiary-100 px-3 py-2 text-sm text-tertiary-700 dark:bg-tertiary-900 dark:text-tertiary-200"
                >
                    <span>These resources could not be refreshed.</span>
                    <Button
                        type="button"
                        size="sm"
                        rounded="lg"
                        variant="clear"
                        onClick={() => void mutate()}
                    >
                        Retry
                    </Button>
                </div>
            )}

            {showPagination && (
                <nav
                    aria-label={`${title} pagination`}
                    className="flex flex-col items-center justify-between gap-3 @min-[30rem]/page:flex-row"
                >
                    <p className="text-sm text-tertiary-600" aria-live="polite">
                        {resultSummary}
                    </p>

                    <div className="flex max-w-full items-center gap-1 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                        <Button
                            type="button"
                            size="sm"
                            rounded="lg"
                            variant="clear"
                            onClick={() => goToPage(activePage - 1)}
                            disabled={!canGoPrevious || navigationDisabled}
                            aria-label="Go to previous page"
                            className="px-2 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <MdChevronLeft className="size-5"/>
                            <span className="hidden @min-[30rem]/page:inline">Previous</span>
                        </Button>

                        {pageTokens.map((token) => (
                            typeof token === "number" ? (
                                <Button
                                    key={token}
                                    type="button"
                                    size="sm"
                                    rounded="lg"
                                    variant={token === activePage ? "fill" : "clear"}
                                    onClick={() => goToPage(token)}
                                    disabled={navigationDisabled}
                                    aria-label={`Go to page ${token}`}
                                    aria-current={token === activePage ? "page" : undefined}
                                    className="min-w-8 px-2 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    {PAGE_NUMBER_FORMATTER.format(token)}
                                </Button>
                            ) : (
                                <span
                                    key={token}
                                    aria-hidden="true"
                                    className="flex size-8 items-center justify-center text-tertiary-600"
                                >
                                    <MdMoreHoriz className="size-5"/>
                                </span>
                            )
                        ))}

                        {pageCount === undefined && (
                            <span className="px-2 text-sm font-medium text-tertiary-600 dark:text-tertiary-300">
                                Page {PAGE_NUMBER_FORMATTER.format(activePage)}
                            </span>
                        )}

                        <Button
                            type="button"
                            size="sm"
                            rounded="lg"
                            variant="clear"
                            onClick={() => goToPage(activePage + 1)}
                            disabled={!canGoNext || navigationDisabled}
                            aria-label="Go to next page"
                            className="px-2 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <span className="hidden @min-[30rem]/page:inline">Next</span>
                            <MdChevronRight className="size-5"/>
                        </Button>
                    </div>
                </nav>
            )}
        </div>
    );
}

const ShelfArrow = ({
    direction,
    controls,
    disabled,
    onClick,
}: {
    direction: "previous" | "next";
    controls: string;
    disabled: boolean;
    onClick: () => void;
}) => {
    const isPrevious = direction === "previous";
    const label = isPrevious ? "Scroll to previous items" : "Scroll to next items";

    return (
        <button
            type="button"
            aria-label={label}
            aria-controls={controls}
            title={label}
            disabled={disabled}
            onClick={onClick}
            className={cn(
                "absolute top-1/2 z-10 flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-tertiary-200 bg-tertiary-20 text-tertiary-700 shadow-lg transition-all hover:bg-tertiary-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:border-tertiary-700 dark:bg-tertiary-900 dark:text-tertiary-100 dark:hover:bg-tertiary-800",
                isPrevious ? "left-2" : "right-2",
                disabled && "pointer-events-none opacity-0",
            )}
        >
            {isPrevious
                ? <MdChevronLeft className="size-6"/>
                : <MdChevronRight className="size-6"/>}
        </button>
    );
};

function CarouselResourceList<K extends EndpointKey>({
    id,
    title,
    endpoint,
    params,
    defaults,
    navigation,
    loader,
    itemKey,
    renderItem,
    emptyState,
    classNames,
    editMode,
}: SharedBodyProps<K> & {
    navigation: Extract<ResourceListNavigation, {mode: "carousel"}>;
}) {
    const viewportRef = useRef<HTMLDivElement>(null);
    const trackRef = useRef<HTMLDivElement>(null);
    const pendingAdvanceRef = useRef<{itemCount: number; scrollLeft: number} | undefined>(undefined);
    const [canScrollPrevious, setCanScrollPrevious] = useState(false);
    const [hasRenderedItemsAhead, setHasRenderedItemsAhead] = useState(false);
    const [cardWidth, setCardWidth] = useState<number>();
    const {
        data,
        items,
        error,
        size,
        setSize,
        mutate,
        isEmpty,
        isLoading,
        isValidating,
        isReachingEnd,
    } = useAPIInfinite(endpoint, params, defaults, {revalidateAll: true});
    const isLoadingMore = !error && (
        isLoading
        || (size > 0 && data !== undefined && data[size - 1] === undefined)
    );

    const uniqueItems = useMemo(() => {
        const seenKeys = new Set<React.Key>();

        return items.flatMap((item, index) => {
            const key = itemKey(item, index);

            if (seenKeys.has(key)) {
                return [];
            }

            seenKeys.add(key);
            return [{item, key}];
        });
    }, [itemKey, items]);

    const updateScrollState = useCallback(() => {
        const viewport = viewportRef.current;

        if (!viewport) {
            return;
        }

        // Distribute cards across the visible viewport, excluding the scrolling track.
        const viewportStyle = getComputedStyle(viewport);
        const columnCount = viewportStyle.gridTemplateColumns.split(" ").length;
        const gap = Number.parseFloat(viewportStyle.columnGap) || 0;
        if (viewport.clientWidth > 0) {
            setCardWidth((viewport.clientWidth - gap * (columnCount - 1)) / columnCount);
        }

        const remainingScroll = viewport.scrollWidth - viewport.clientWidth - viewport.scrollLeft;

        if (
            pendingAdvanceRef.current
            && Math.abs(viewport.scrollLeft - pendingAdvanceRef.current.scrollLeft)
                > SCROLL_EDGE_TOLERANCE_PX
        ) {
            pendingAdvanceRef.current = undefined;
        }

        setCanScrollPrevious(viewport.scrollLeft > SCROLL_EDGE_TOLERANCE_PX);
        setHasRenderedItemsAhead(remainingScroll > SCROLL_EDGE_TOLERANCE_PX);
    }, []);

    useEffect(() => {
        const viewport = viewportRef.current;

        if (!viewport) {
            return;
        }

        updateScrollState();
        viewport.addEventListener("scroll", updateScrollState, {passive: true});

        const resizeObserver = new ResizeObserver(updateScrollState);
        resizeObserver.observe(viewport);
        if (trackRef.current) {
            resizeObserver.observe(trackRef.current);
        }

        return () => {
            viewport.removeEventListener("scroll", updateScrollState);
            resizeObserver.disconnect();
        };
    }, [updateScrollState]);

    useEffect(() => {
        updateScrollState();
    }, [isReachingEnd, uniqueItems.length, updateScrollState]);

    const getScrollDistance = useCallback(() => {
        const viewport = viewportRef.current;

        if (!viewport) {
            return 0;
        }

        return typeof navigation.scrollAmount === "number"
            && Number.isFinite(navigation.scrollAmount)
            ? Math.max(1, navigation.scrollAmount)
            : Math.max(1, viewport.clientWidth - 64);
    }, [navigation.scrollAmount]);

    const scrollBy = useCallback((direction: -1 | 1) => {
        const viewport = viewportRef.current;

        if (!viewport) {
            return;
        }

        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        viewport.scrollBy({
            left: direction * getScrollDistance(),
            behavior: reduceMotion ? "auto" : "smooth",
        });
    }, [getScrollDistance]);

    const scrollPrevious = useCallback(() => {
        scrollBy(-1);
    }, [scrollBy]);

    const scrollNext = useCallback(async () => {
        if (hasRenderedItemsAhead) {
            scrollBy(1);
            return;
        }

        if (error || isReachingEnd || isLoadingMore) {
            return;
        }

        const viewport = viewportRef.current;
        if (!viewport) {
            return;
        }

        pendingAdvanceRef.current = {
            itemCount: uniqueItems.length,
            scrollLeft: viewport.scrollLeft,
        };
        await setSize(size + 1);
    }, [
        hasRenderedItemsAhead,
        error,
        isReachingEnd,
        isLoadingMore,
        scrollBy,
        setSize,
        size,
        uniqueItems.length,
    ]);

    useEffect(() => {
        const pendingAdvance = pendingAdvanceRef.current;

        if (!pendingAdvance) {
            return;
        }

        if (uniqueItems.length > pendingAdvance.itemCount) {
            pendingAdvanceRef.current = undefined;
            scrollBy(1);
            return;
        }

        if (!isLoadingMore) {
            pendingAdvanceRef.current = undefined;
        }
    }, [isLoadingMore, scrollBy, uniqueItems.length]);

    if (error && uniqueItems.length === 0) {
        console.error("PaginatedResourceList carousel error:", error);
        return <ErrorState/>;
    }

    const hasLoadMoreError = Boolean(error && uniqueItems.length > 0);
    const canScrollNext = hasRenderedItemsAhead || (!isReachingEnd && !hasLoadMoreError);
    const carouselId = `${id}-carousel`;

    return (
        <div className="min-w-0 max-w-full">
            <div className="relative isolate min-w-0 max-w-full">
                <div
                    aria-hidden="true"
                    className={cn(
                        "pointer-events-none absolute inset-y-0 -left-px z-1 w-[calc(4rem+1px)] bg-linear-to-r from-white from-[2px] to-transparent transition-opacity duration-200 motion-reduce:transition-none dark:from-black",
                        canScrollPrevious && !isLoading ? "opacity-100" : "opacity-0",
                    )}
                />
                <div
                    aria-hidden="true"
                    className={cn(
                        "pointer-events-none absolute inset-y-0 -right-px z-1 w-[calc(4rem+1px)] bg-linear-to-l from-white from-[2px] to-transparent transition-opacity duration-200 motion-reduce:transition-none dark:from-black",
                        hasRenderedItemsAhead && !isLoading ? "opacity-100" : "opacity-0",
                    )}
                />
                <ShelfArrow
                    direction="previous"
                    controls={carouselId}
                    disabled={!canScrollPrevious || isLoading}
                    onClick={scrollPrevious}
                />
                <ShelfArrow
                    direction="next"
                    controls={carouselId}
                    disabled={
                        !canScrollNext
                        || isLoading
                        || (isLoadingMore && !hasRenderedItemsAhead)
                    }
                    onClick={scrollNext}
                />

                <div
                    id={carouselId}
                    ref={viewportRef}
                    role="region"
                    aria-label={`${title} carousel`}
                    aria-busy={isLoading || isValidating}
                    tabIndex={0}
                    className="resource-grid relative z-0 w-full min-w-0 snap-x snap-mandatory overflow-x-auto overscroll-x-contain contain-[inline-size] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                    <div
                        ref={trackRef}
                        role="list"
                        className={cn(
                            "flex min-w-0 gap-4 py-1",
                            isLoading ? "col-span-1" : "col-span-full w-max min-w-full",
                            classNames?.list,
                        )}
                    >
                        {isLoading ? (
                            <div className={cn(
                                "w-full shrink-0 snap-start",
                                classNames?.carouselItem,
                            )} style={{width: cardWidth}}>
                                {loader(Layout.Grid)}
                            </div>
                        ) : (
                            uniqueItems.map(({item, key}) => (
                                <div
                                    key={key}
                                    role="listitem"
                                    className={cn(
                                        "w-full shrink-0 snap-start",
                                        classNames?.carouselItem,
                                    )}
                                    style={{width: cardWidth}}
                                >
                                    {renderItem(item, Layout.Grid, editMode)}
                                </div>
                            ))
                        )}

                        {isLoadingMore && uniqueItems.length > 0 && !isReachingEnd && (
                            <div
                                aria-hidden="true"
                                className={cn(
                                    "w-full shrink-0 snap-start",
                                    classNames?.carouselItem,
                                )}
                                style={{width: cardWidth}}
                            >
                                {loader(Layout.Grid)}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {hasLoadMoreError && (
                <div
                    role="alert"
                    className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-tertiary-100 px-3 py-2 text-sm text-tertiary-700 dark:bg-tertiary-900 dark:text-tertiary-200"
                >
                    <span>These resources could not be refreshed.</span>
                    <Button
                        type="button"
                        size="sm"
                        rounded="lg"
                        variant="clear"
                        onClick={() => void mutate()}
                    >
                        Retry
                    </Button>
                </div>
            )}

            {isEmpty && (emptyState ?? <EmptyState/>)}
        </div>
    );
}

export function PaginatedResourceList<K extends EndpointKey>({
    title,
    id,
    endpoint,
    params = {},
    defaults,
    navigation = {mode: "pagination"},
    defaultLayout,
    loader,
    itemKey,
    renderItem,
    emptyState,
    className,
    classNames,
    showControls = true,
    showLayoutSwitch = true,
    showSearch = true,
    showFilters = true,
    showSorting = true,
    showGrouping = true,
    editMode = false,
    actions,
    ...sectionProps
}: Props<K>) {
    const navigationMode = navigation.mode ?? "pagination";
    const query = useResourceListQuery(endpoint, params, defaults, id);
    const [layout, setLayout] = useState<Layout>(
        editMode ? Layout.List : defaultLayout ?? Layout.Grid,
    );

    useEffect(() => {
        if (editMode) {
            setLayout(Layout.List);
        }
    }, [editMode]);

    const {requestParams} = query;
    const requestIdentity = getAPIPageIdentity(endpoint, requestParams, defaults);
    const effectiveShowLayoutSwitch = navigationMode === "pagination"
        && showLayoutSwitch
        && !editMode;
    const hasQueryControls = showSearch || showFilters || showSorting;
    const canGroup = navigationMode === "pagination" && showGrouping && query.groupingOptions.length > 0;
    const grouping = canGroup ? query.selectedGrouping : undefined;
    const renderControls = showControls && (canGroup || effectiveShowLayoutSwitch || hasQueryControls);
    const titleId = `${id}-title`;
    const numberedNavigation = navigation as Extract<
        ResourceListNavigation,
        {mode?: "pagination"}
    >;
    const effectiveNumberedNavigation = query.hasUserFilters
        ? {...numberedNavigation, totalCount: undefined}
        : numberedNavigation;

    return (
        <section
            id={id}
            aria-labelledby={titleId}
            className={cn("flex flex-col gap-4", className)}
            {...sectionProps}
        >
            <header className="flex flex-col justify-between gap-2 lg:@min-[45rem]/page:flex-row">
                <h2
                    id={titleId}
                    className="truncate text-2xl font-semibold transition-all duration-300 ease-in-out"
                >
                    {title}
                </h2>

                {(renderControls || actions) && (
                    <div className="relative flex max-w-full flex-wrap items-center justify-end gap-2 self-end @min-[30rem]/page:gap-4">
                        {renderControls && canGroup && <ResourceGroupingControl options={query.groupingOptions} value={query.grouping} onChange={query.setGrouping}/>}
                        {renderControls && canGroup && (effectiveShowLayoutSwitch || hasQueryControls) && <ControlsDivider/>}
                        {renderControls && effectiveShowLayoutSwitch && (
                            <LayoutSwitch layout={layout} setLayout={setLayout}/>
                        )}
                        {renderControls && effectiveShowLayoutSwitch && hasQueryControls && <ControlsDivider/>}
                        {renderControls && hasQueryControls && (
                            <div className="relative flex gap-2">
                                {showSearch && <Search key={query.scopeKey} search={query.search} setSearch={query.setSearch}/>}
                                {showFilters && (
                                    <ResourceFilters
                                        key={`filters-${query.scopeKey}`}
                                        endpointKey={endpoint.key}
                                        scope={query.scopeFilters}
                                        conditions={query.conditions}
                                        draft={query.filterDraft}
                                        onDraftChange={query.setFilterDraft}
                                        onApply={query.setConditions}
                                    />
                                )}
                                {showSorting && (
                                    <ResourceSorting
                                        key={`sorting-${query.scopeKey}`}
                                        endpointKey={endpoint.key}
                                        layers={query.sorting}
                                        onApply={query.setSorting}
                                    />
                                )}
                            </div>
                        )}
                        {actions}
                    </div>
                )}
            </header>

            {showControls && showFilters && (
                <ResourceFilterChips endpointKey={endpoint.key} conditions={query.filterDraft}
                    appliedConditions={query.conditions} onRemove={query.removeFilterCondition}/>
            )}

            {navigationMode === "carousel" ? (
                <CarouselResourceList
                    key={`carousel-${requestIdentity}`}
                    id={id}
                    title={title}
                    endpoint={endpoint}
                    params={requestParams}
                    defaults={defaults}
                    navigation={navigation as Extract<ResourceListNavigation, {mode: "carousel"}>}
                    loader={loader}
                    itemKey={itemKey}
                    renderItem={renderItem}
                    emptyState={emptyState}
                    classNames={classNames}
                    editMode={editMode}
                />
            ) : grouping ? (
                <ServerGroupedResources endpoint={endpoint} params={requestParams} grouping={grouping}
                    className={pageListClassName(layout, classNames?.list)} loader={loader(layout)} itemKey={itemKey}
                    renderItem={item => renderItem(item, layout, editMode)} emptyState={emptyState}/>
            ) : (
                <NumberedResourceList
                    id={id}
                    title={title}
                    endpoint={endpoint}
                    params={requestParams}
                    defaults={defaults}
                    navigation={effectiveNumberedNavigation}
                    layout={layout}
                    loader={loader}
                    itemKey={itemKey}
                    renderItem={renderItem}
                    emptyState={emptyState}
                    classNames={classNames}
                    editMode={editMode}
                />
            )}
        </section>
    );
}
