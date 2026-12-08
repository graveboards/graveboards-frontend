"use client";

import React, {ComponentProps, useEffect} from 'react';
import {InfiniteParams, useAPIInfinite} from "@/hooks/use-swr-infinite-wrapper";
import {cn} from "@/lib/utils";
import InfiniteScroll from "react-infinite-scroll-component";
import {MdClose, MdGridView, MdOutlineViewAgenda, MdSearch} from "react-icons/md";
import clsx from "clsx";
import {EndpointDefinition, EndpointKey, EndpointSpecification} from "@/types/endpoints";
import {useDebouncedValue} from "@/hooks/use-debounced-value";
import {useResourceListQuery} from "@/hooks/use-resource-list-query";
import {ResourceFilters, ResourceFilterChips} from "./resource-controls/resource-filters";
import {ResourceSorting} from "./resource-controls/resource-sorting";
import {ResourceGroupingControl} from "./resource-controls/resource-grouping";
import {ServerGroupedResources} from "./resource-controls/server-grouped-resources";
import {usePreferences} from "@/lib/preferences";

export enum Layout {
    List = "list",
    Grid = "grid",
}

const SEARCH_DEBOUNCE_MS = 500;

type ItemOf<K extends EndpointKey> = EndpointSpecification[K]["page"][number];

type Props<K extends EndpointKey> = {
    title: string;

    defaultLayout?: Layout;

    endpoint: EndpointDefinition<K>;
    params: InfiniteParams<K>;
    defaults?: InfiniteParams<K>;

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
    itemKey: (item: ItemOf<K>, index: number) => React.Key;
    renderItem: (item: ItemOf<K>, view: Layout, editMode?: boolean) => React.ReactNode;

    classNames?: {
        list?: string;
    }
} & ComponentProps<"div">;

/** The page's own layout, or the user's preferred one where the list offers a switch. Switching on the page wins. */
const useListLayout = (defaultLayout: Layout | undefined, switchable: boolean, editMode: boolean) => {
    const {listLayout} = usePreferences();
    const [chosenLayout, setLayout] = React.useState<Layout | null>(null);
    const preferredLayout = switchable && listLayout !== "page" ? listLayout as Layout : defaultLayout ?? Layout.Grid;

    return [editMode ? Layout.List : chosenLayout ?? preferredLayout, setLayout] as const;
};

export function InfiniteResourceList<K extends EndpointKey>({
                                                                title,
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
                                                                ...props
                                                            }: Props<K>) {
    if (editMode) {
        showLayoutSwitch = false;
    }

    const [layout, setLayout] = useListLayout(defaultLayout, showLayoutSwitch, editMode);
    const query = useResourceListQuery(endpoint, params, defaults);
    const canGroup = showGrouping && query.groupingOptions.length > 0;
    showControls = showControls && (canGroup || showLayoutSwitch || showSearch || showFilters || showSorting);
    const grouping = canGroup ? query.selectedGrouping : undefined;
    const listClassName = cn("overflow-visible", layout === Layout.Grid ? "resource-grid" : "flex flex-col gap-2", classNames?.list);

    const {items, error, size, setSize, isReachingEnd, isEmpty, isValidating} = useAPIInfinite(
        endpoint,
        query.requestParams,
        defaults,
        undefined,
        !grouping,
    );

    useEffect(() => {
        if (typeof window === "undefined") {
            return;
        }

        if (grouping || error || isEmpty || isReachingEnd || isValidating) {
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
    }, [grouping, error, isEmpty, isReachingEnd, isValidating, items.length, setSize, size]);

    return (
        <section
            className={cn("flex flex-col gap-4", className)}
            {...props}
        >
            <header className="flex flex-col justify-between gap-2 lg:@min-[45rem]/page:flex-row">
                <h1 className="text-2xl font-semibold truncate transition-all duration-300 ease-in-out">
                    {title}
                </h1>

                {(showControls || actions) && (
                    <div className="relative flex max-w-full flex-wrap items-center justify-end gap-2 self-end @min-[30rem]/page:gap-4">
                        {showControls && canGroup && <ResourceGroupingControl options={query.groupingOptions} value={query.grouping} onChange={query.setGrouping}/>}
                        {showControls && canGroup && (showLayoutSwitch || showSearch || showFilters || showSorting) && <ControlsDivider/>}
                        {showControls && showLayoutSwitch && <LayoutSwitch layout={layout} setLayout={setLayout}/>}
                        {showControls && showLayoutSwitch && (showSearch || showFilters || showSorting) && <ControlsDivider/>}
                        {showControls && (showSearch || showFilters || showSorting) && (
                            <div className="flex gap-2 relative">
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
            {!grouping && error && (
                <p role="alert" className="text-center text-primary-500">
                    Failed to load resources. Try adjusting your filters or retry shortly.
                </p>
            )}
            {grouping ? (
                <ServerGroupedResources endpoint={endpoint} params={query.requestParams} grouping={grouping}
                    className={listClassName} loader={loader(layout)} itemKey={itemKey}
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
                    {items.map((item, idx) => (
                        <React.Fragment key={itemKey(item, idx)}>
                            {renderItem(item, layout, editMode)}
                        </React.Fragment>
                    ))}
                </InfiniteScroll>
            )}
            {!grouping && isEmpty && (
                <div className="flex flex-col items-center justify-center py-12">
                    <p className="text-center text-2xl font-semibold text-tertiary-400">No results found</p>
                    <p className="text-center text-md text-muted-foreground text-tertiary-600">Try adjusting your search
                        criteria or filters.</p>
                </div>
            )}
        </section>
    );
}

export const ControlsDivider = () => {
    return (
        <div className="hidden h-6 w-px bg-tertiary-200 dark:bg-tertiary-700 @min-[30rem]/page:block"/>
    );
}

export const LayoutSwitch = ({layout, setLayout}: {
    layout: Layout,
    setLayout: (layout: Layout) => void
}) => {
    const nextLayout = layout === Layout.Grid ? Layout.List : Layout.Grid;

    return (
        <>
            <div className="block @min-[30rem]/page:hidden">
                <LayoutSwitchButton
                    onClick={() => setLayout(nextLayout)}
                    isActive={true}
                    ariaLabel={`Switch to ${nextLayout} view`}
                >
                    <div
                        className={cn("items-center gap-1.5 pr-1", layout === Layout.Grid ? 'flex' : 'hidden')}>
                        <MdGridView className="size-5"/>
                        Grid
                    </div>
                    <div
                        className={cn("items-center gap-1.5 pr-1", layout === Layout.List ? 'flex' : 'hidden')}>
                        <MdOutlineViewAgenda className="size-5"/>
                        List
                    </div>
                </LayoutSwitchButton>
            </div>
            <div className="hidden gap-2 @min-[30rem]/page:flex">
                <LayoutSwitchButton
                    onClick={() => setLayout(Layout.List)}
                    isActive={layout === Layout.List}
                    ariaLabel="Use list view"
                    ariaPressed={layout === Layout.List}
                >
                    <MdOutlineViewAgenda className="size-5"/>
                </LayoutSwitchButton>
                <LayoutSwitchButton
                    onClick={() => setLayout(Layout.Grid)}
                    isActive={layout === Layout.Grid}
                    ariaLabel="Use grid view"
                    ariaPressed={layout === Layout.Grid}
                >
                    <MdGridView className="size-5"/>
                </LayoutSwitchButton>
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

export const Search = ({search, setSearch}: {
    search?: string,
    setSearch: React.Dispatch<React.SetStateAction<string>>
}) => {
    const [open, setOpen] = React.useState(Boolean(search));
    const [value, setValue] = React.useState(search ?? "");
    const debouncedValue = useDebouncedValue(value, SEARCH_DEBOUNCE_MS);

    const inputRef = React.useRef<HTMLInputElement>(null);
    const inputId = React.useId();

    useEffect(() => {
        setValue(search ?? "");
        if (search && search.length > 0) {
            setOpen(true);
        }
    }, [search]);

    useEffect(() => {
        setSearch(debouncedValue);
    }, [debouncedValue, setSearch]);

    const toggleOpen = () => {
        setOpen(prev => !prev);

        if (!open) {
            inputRef.current?.focus();
        }
    }

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newValue = e.target.value;
        setValue(newValue);
    }

    const clearValue = () => {
        setValue('');
        setSearch('');
    }

    return (
        <div
            className={cn(
                open && 'bg-tertiary-100 dark:bg-tertiary-900',
                "flex items-center rounded-lg transition-all duration-300 ease-in-out relative"
            )}>
            <div
                className={cn("absolute inset-0 flex border-primary-500 border-2 rounded-lg duration-300 ease-in-out pointer-events-none z-1", value.length > 0 ? "opacity-100" : "opacity-0")}/>
            <button
                    type="button"
                    onClick={toggleOpen}
                    aria-label={open ? "Close resource search" : "Open resource search"}
                    aria-expanded={open}
                    aria-controls={inputId}
                    className={cn(
                        "p-1 size-9 rounded-lg hover:bg-tertiary-100 active:bg-tertiary-200 dark:hover:bg-tertiary-900 dark:active:bg-tertiary-800 flex items-center justify-center transition-all duration-300 ease-in-out box-border border-2 border-transparent",
                        value.length > 0 ? "text-primary-500" : "text-tertiary-600"
                    )}>
                <MdSearch className="size-5"/>
            </button>
            <input
                id={inputId}
                ref={inputRef}
                aria-label="Search resources"
                className={cn(
                    "bg-transparent outline-hidden ring-none transition-all duration-300 ease-in-out",
                    open ? "opacity-100 @max-[25rem]/page:w-24 max-w-32 @min-[30rem]/page:max-w-40" : "opacity-0 max-w-0"
                )}
                type="text"
                value={value}
                onChange={handleChange}
            />
            <button
                type="button"
                onClick={clearValue}
                disabled={value.length === 0}
                aria-label="Clear resource search"
                className={cn(
                    "rounded-lg enabled:hover:bg-tertiary-100 enabled:active:bg-tertiary-200 dark:enabled:hover:bg-tertiary-900 dark:enabled:active:bg-tertiary-800 flex items-center justify-center transition-all duration-300 ease-in-out z-0",
                    open ? "p-1 size-9" : "p-0 w-0",
                    value.length > 0 ? "text-primary-500 opacity-100" : "opacity-0"
                )}
            >
                <MdClose className="size-5"/>
            </button>
        </div>
    );
};
