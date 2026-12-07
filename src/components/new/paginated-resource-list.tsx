"use client";

import {useResourceListQuery} from "@/hooks/use-resource-list-query";
import {PagedResourceItems} from "./resource-controls/paged-resource-items";
import {ResourceListHeader} from "./resource-controls/resource-list-header";
import type {ResourceListBaseProps} from "./resource-controls/resource-list-props";
import {ResourceEmptyState, ResourceLoadError, ResourceRefreshError} from "./resource-controls/resource-states";
import {ServerGroupedResources} from "./resource-controls/server-grouped-resources";

import React, {
    ComponentPropsWithoutRef,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import {MdChevronLeft, MdChevronRight} from "react-icons/md";
import {BOARD_VIEW, Layout, LayoutSwitch, resourceListClassName, useListLayout} from "@/components/new/infinite-resource-list";
import {
    InfiniteParams,
    useAPIInfinite,
} from "@/hooks/use-swr-infinite-wrapper";
import {getAPIPageIdentity} from "@/hooks/use-swr-page-wrapper";
import {cn} from "@/lib/utils";
import {EndpointDefinition, EndpointKey} from "@/types/endpoints";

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

type Props<K extends EndpointKey> = ResourceListBaseProps<K> & {
    id: string;

    params?: InfiniteParams<K>;
    /** Carousel mode also uses `itemKey` to de-duplicate resources when offset pages shift. */
    navigation?: ResourceListNavigation;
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

const SCROLL_EDGE_TOLERANCE_PX = 2;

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
        return <ResourceLoadError onRetry={() => void mutate()}/>;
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

            {hasLoadMoreError && <ResourceRefreshError className="mt-3" onRetry={() => void mutate()}/>}

            {isEmpty && (emptyState ?? <ResourceEmptyState/>)}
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
    // A carousel is always a row of grid cards.
    const effectiveShowLayoutSwitch = navigationMode === "pagination"
        && showLayoutSwitch
        && !editMode;
    const [view, setLayout] = useListLayout(defaultLayout, effectiveShowLayoutSwitch, editMode);
    // A paginated list offers no board, so its view is always a card layout.
    const layout = view === BOARD_VIEW ? Layout.List : view;

    const {requestParams} = query;
    const requestIdentity = getAPIPageIdentity(endpoint, requestParams, defaults);
    const canGroup = navigationMode === "pagination" && showGrouping && query.groupingOptions.length > 0;
    const grouping = canGroup ? query.selectedGrouping : undefined;
    const titleId = `${id}-title`;
    const numberedNavigation = navigation as Extract<
        ResourceListNavigation,
        {mode?: "pagination"}
    >;
    const listClassName = resourceListClassName(layout, classNames?.list);

    return (
        <section
            id={id}
            aria-labelledby={titleId}
            className={cn("flex flex-col gap-4", className)}
            {...sectionProps}
        >
            <ResourceListHeader
                title={title}
                titleId={titleId}
                heading="h2"
                endpointKey={endpoint.key}
                query={query}
                showControls={showControls}
                canGroup={canGroup}
                showSearch={showSearch}
                showFilters={showFilters}
                showSorting={showSorting}
                layoutSwitch={effectiveShowLayoutSwitch && <LayoutSwitch layout={layout} setLayout={setLayout}/>}
                actions={actions}
            />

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
                    className={listClassName} loader={loader(layout)} itemKey={itemKey}
                    renderItem={item => renderItem(item, layout, editMode)} emptyState={emptyState}/>
            ) : (
                <PagedResourceItems
                    id={id}
                    title={title}
                    endpoint={endpoint}
                    params={requestParams}
                    defaults={defaults}
                    defaultPage={numberedNavigation.defaultPage}
                    siblingCount={numberedNavigation.siblingCount}
                    // A count given for the whole list no longer holds once the user narrows it.
                    totalCount={query.hasUserFilters ? undefined : numberedNavigation.totalCount}
                    className={listClassName}
                    loader={loader(layout)}
                    itemKey={itemKey}
                    renderItem={item => renderItem(item, layout, editMode)}
                    emptyState={emptyState}
                />
            )}
        </section>
    );
}
