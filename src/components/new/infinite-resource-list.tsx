"use client";

import React, {ComponentProps, useCallback, useEffect, useRef} from 'react';
import {InfiniteParams, useAPIInfinite} from "@/hooks/use-swr-infinite-wrapper";
import {cn} from "@/lib/utils";
import InfiniteScroll from "react-infinite-scroll-component";
import {MdGridView, MdOutlineViewAgenda, MdOutlineViewKanban} from "react-icons/md";
import clsx from "clsx";
import {EndpointKey, EndpointSpecification} from "@/types/endpoints";
import {useResourceListQuery} from "@/hooks/use-resource-list-query";
import {ResourceListHeader} from "./resource-controls/resource-list-header";
import type {ResourceListBaseProps} from "./resource-controls/resource-list-props";
import {ResourceEmptyState, ResourceLoadError} from "./resource-controls/resource-states";
import {ServerGroupedResources} from "./resource-controls/server-grouped-resources";
import {usePreferences} from "@/lib/preferences";
import {readListState, writeListState} from "@/lib/list-state";

export enum Layout {
    List = "list",
    Grid = "grid",
}

/** The board is not a card layout: it replaces the list with one that has a column per status. */
export const BOARD_VIEW = "board";
export type ListView = Layout | typeof BOARD_VIEW;

/** How a list lays out its items in each view. */
export const resourceListClassName = (layout: Layout, className?: string) => cn(
    "overflow-visible",
    layout === Layout.Grid ? "resource-grid" : "flex flex-col gap-2",
    className,
);

type Props<K extends EndpointKey> = ResourceListBaseProps<K> & {
    /** The title is the page heading unless the page has its own, such as a queue name. */
    headingLevel?: 1 | 2;
    /** The first page, loaded on the server; shown until the user changes the list's search, filters or sorting. */
    initialPage?: EndpointSpecification[K]["page"];
    params: InfiniteParams<K>;
    /** Offers a board view; given the list's search, filters and sorting, it replaces the list. */
    renderBoard?: (params: InfiniteParams<K>) => React.ReactNode;
    /** Where the user's view, filters, sorting and grouping are remembered; the list's id unless given. */
    storageId?: string;

    classNames?: {
        list?: string;
    }
} & ComponentProps<"div">;

/**
 * The page's own layout, or the user's preferred one where the list offers a switch. Switching on the page wins,
 * and is remembered under the list's id.
 */
export const useListLayout = (defaultLayout: Layout | undefined, switchable: boolean, editMode: boolean, hasBoard = false, persistId?: string) => {
    const {listLayout} = usePreferences();
    const [remembered, setRemembered] = React.useState<ListView | null>(null);
    const [switched, setSwitched] = React.useState<ListView | null>(null);
    const preferredLayout = switchable && listLayout !== "page" ? listLayout as Layout : defaultLayout ?? Layout.Grid;

    // Read after mounting, so the first render matches what the server rendered.
    useEffect(() => setRemembered((readListState(persistId).view as ListView | undefined) ?? null), [persistId]);

    const setLayout = useCallback((layout: ListView) => {
        setSwitched(layout);
        writeListState(persistId, {view: layout});
    }, [persistId]);

    // A remembered view the list no longer offers is ignored.
    const offered = (layout: ListView | null) => (
        layout === BOARD_VIEW ? hasBoard : layout !== null && switchable
    ) ? layout : null;
    const chosenLayout = offered(switched) ?? offered(remembered);
    const chosenBoard = hasBoard && chosenLayout === BOARD_VIEW;

    // Edit mode is a list, which the board may replace when it is offered.
    return [chosenBoard ? BOARD_VIEW : editMode ? Layout.List : chosenLayout ?? preferredLayout, setLayout] as const;
};

export function InfiniteResourceList<K extends EndpointKey>({
                                                                title,
                                                                headingLevel = 1,
                                                                initialPage,
                                                                endpoint,
                                                                defaultLayout,
                                                                params = {},
                                                                defaults,
                                                                loader,
                                                                itemKey,
                                                                renderItem,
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
                                                                renderBoard,
                                                                storageId,
                                                                ...props
                                                            }: Props<K>) {
    // Edit mode is always a list, unless a board is offered as the one other choice.
    if (editMode && !renderBoard) {
        showLayoutSwitch = false;
    }

    const persistId = storageId ?? props.id;
    const [view, setLayout] = useListLayout(defaultLayout, showLayoutSwitch, editMode, Boolean(renderBoard), persistId);
    const isBoard = view === BOARD_VIEW;
    const layout = view === BOARD_VIEW ? Layout.List : view;
    const layouts: ListView[] = editMode ? [Layout.List] : [Layout.List, Layout.Grid];
    if (renderBoard) layouts.push(BOARD_VIEW);
    const query = useResourceListQuery(endpoint, params, defaults, persistId);
    // A board already has a column per status, which is the grouping that matters there.
    const canGroup = showGrouping && !isBoard && query.groupingOptions.length > 0;
    const grouping = canGroup ? query.selectedGrouping : undefined;
    const listClassName = resourceListClassName(layout, classNames?.list);
    const titleId = React.useId();

    // The server loaded the first page for the query the list starts with, so it only stands in for that one.
    const requestKey = JSON.stringify(query.requestParams);
    const initialRequestKey = useRef(requestKey);
    const fallbackPage = requestKey === initialRequestKey.current ? initialPage : undefined;
    const {items, error, size, setSize, isReachingEnd, isEmpty, isValidating} = useAPIInfinite(
        endpoint,
        query.requestParams,
        defaults,
        fallbackPage ? {fallbackData: [fallbackPage]} : undefined,
        !grouping && !isBoard,
    );

    useEffect(() => {
        if (typeof window === "undefined") {
            return;
        }

        if (isBoard || grouping || error || isEmpty || isReachingEnd || isValidating) {
            return;
        }

        const isPageScrollable = document.documentElement.scrollHeight > window.innerHeight;
        if (isPageScrollable) {
            return;
        }

        const timeout = setTimeout(() => {
            setSize(size + 1);
        }, 0);

        return () => clearTimeout(timeout);
    }, [isBoard, grouping, error, isEmpty, isReachingEnd, isValidating, items.length, setSize, size]);

    return (
        <section
            aria-labelledby={titleId}
            className={cn("flex flex-col gap-4", className)}
            {...props}
        >
            <ResourceListHeader
                title={title}
                titleId={titleId}
                heading={headingLevel === 1 ? "h1" : "h2"}
                endpointKey={endpoint.key}
                query={query}
                showControls={showControls}
                canGroup={canGroup}
                showSearch={showSearch}
                showFilters={showFilters}
                showSorting={showSorting}
                layoutSwitch={showLayoutSwitch && <LayoutSwitch layout={view} setLayout={setLayout} layouts={layouts}/>}
                actions={actions}
            />
            {!isBoard && !grouping && error && <ResourceLoadError/>}
            {isBoard && renderBoard ? (
                renderBoard(query.requestParams)
            ) : grouping ? (
                <ServerGroupedResources endpoint={endpoint} params={query.requestParams} grouping={grouping}
                    groupHeadingLevel={headingLevel === 1 ? 2 : 3} className={listClassName} loader={loader(layout)} itemKey={itemKey}
                    renderItem={item => renderItem(item, layout, editMode)}/>
            ) : (
                <InfiniteScroll
                    next={() => setSize(size + 1)}
                    hasMore={!error && !isReachingEnd}
                    loader={loader(layout)}
                    dataLength={items.length}
                    style={{overflow: "visible"}}
                    className={listClassName}
                    scrollThreshold={0.9}
                >
                    {/* The list roles sit on layout-free wrappers, so the cards stay the grid or flex items. */}
                    <div role="list" aria-busy={isValidating} className="contents">
                        {items.map((item, idx) => (
                            <div key={itemKey(item, idx)} role="listitem" className="contents">
                                {renderItem(item, layout, editMode)}
                            </div>
                        ))}
                    </div>
                </InfiniteScroll>
            )}
            {!isBoard && !grouping && isEmpty && <ResourceEmptyState/>}
        </section>
    );
}

const layoutOptions = {
    [Layout.List]: {label: "List", Icon: MdOutlineViewAgenda},
    [Layout.Grid]: {label: "Grid", Icon: MdGridView},
    [BOARD_VIEW]: {label: "Board", Icon: MdOutlineViewKanban},
} as const;

export const LayoutSwitch = <V extends ListView = Layout>({layout, setLayout, layouts = [Layout.List, Layout.Grid] as V[]}: {
    layout: V,
    setLayout: (layout: V) => void,
    layouts?: readonly V[],
}) => {
    const nextLayout = layouts[(layouts.indexOf(layout) + 1) % layouts.length];

    return (
        <>
            <div className="block @min-[30rem]/page:hidden">
                <LayoutSwitchButton
                    onClick={() => setLayout(nextLayout)}
                    isActive={true}
                    ariaLabel={`Switch to ${nextLayout} view`}
                >
                    {layouts.map((option) => {
                        const {label, Icon} = layoutOptions[option];

                        return (
                            <div key={option}
                                 className={cn("items-center gap-1.5 pr-1", layout === option ? 'flex' : 'hidden')}>
                                <Icon className="size-5"/>
                                {label}
                            </div>
                        );
                    })}
                </LayoutSwitchButton>
            </div>
            <div className="hidden gap-2 @min-[30rem]/page:flex">
                {layouts.map((option) => {
                    const {label, Icon} = layoutOptions[option];

                    return (
                        <LayoutSwitchButton
                            key={option}
                            onClick={() => setLayout(option)}
                            isActive={layout === option}
                            ariaLabel={`Use ${label.toLowerCase()} view`}
                            ariaPressed={layout === option}
                        >
                            <Icon className="size-5"/>
                        </LayoutSwitchButton>
                    );
                })}
            </div>
        </>
    )
}

const LayoutSwitchButton = ({onClick, isActive, ariaLabel, ariaPressed, children}: {
    onClick: () => void,
    isActive: boolean,
    ariaLabel: string,
    ariaPressed?: boolean,
    children: React.ReactNode
}) => {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-label={ariaLabel}
            aria-pressed={ariaPressed}
            className={clsx(
                `p-1.5 h-9 rounded-lg hover:bg-tertiary-100 active:bg-tertiary-200 dark:hover:bg-tertiary-900 dark:active:bg-tertiary-800 flex items-center border-2 justify-center transition-colors duration-300 ease-in-out`,
                isActive ? 'text-primary-500 border-primary-500' : 'text-tertiary-600 border-transparent'
            )}>
            {children}
        </button>
    )
}
