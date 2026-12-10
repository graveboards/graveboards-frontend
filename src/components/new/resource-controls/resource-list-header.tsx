"use client";

import type {ReactNode} from "react";
import type {useResourceListQuery} from "@/hooks/use-resource-list-query";
import type {EndpointKey} from "@/types/endpoints";
import {ResourceFilterChips, ResourceFilters} from "./resource-filters";
import {ResourceGroupingControl} from "./resource-grouping";
import {ResourceSearch} from "./resource-search";
import {ResourceSorting} from "./resource-sorting";

/** The parts of a list's query that its controls read and change. */
type ListQuery = Pick<ReturnType<typeof useResourceListQuery>,
    | "scopeKey" | "scopeFilters"
    | "search" | "setSearch"
    | "conditions" | "filterDraft" | "setFilterDraft" | "setConditions" | "removeFilterCondition"
    | "sorting" | "setSorting"
    | "grouping" | "groupingOptions" | "setGrouping">;

interface ResourceListHeaderProps {
    title: string;
    titleId?: string;
    /** A list that is the page's subject is an `h1`; a list among others on the page is an `h2`. */
    heading?: "h1" | "h2";
    endpointKey: EndpointKey;
    query: ListQuery;
    showControls: boolean;
    /** Whether the grouping control is offered. */
    canGroup: boolean;
    showSearch: boolean;
    showFilters: boolean;
    showSorting: boolean;
    /** The list's view switch, when it offers one. */
    layoutSwitch?: ReactNode;
    /** Page-level buttons shown after the list controls. */
    actions?: ReactNode;
}

const ControlsDivider = () => (
    <div className="hidden h-6 w-px bg-tertiary-200 dark:bg-tertiary-700 @min-[30rem]/page:block"/>
);

/** The title of a resource list with its controls: grouping, view, search, filters and sorting, then the applied filters. */
export function ResourceListHeader({
    title, titleId, heading: Heading = "h1", endpointKey, query,
    showControls, canGroup, showSearch, showFilters, showSorting, layoutSwitch, actions,
}: ResourceListHeaderProps) {
    const hasQueryControls = showSearch || showFilters || showSorting;
    const hasLayoutSwitch = Boolean(layoutSwitch);
    const renderControls = showControls && (canGroup || hasLayoutSwitch || hasQueryControls);

    return (
        <>
            <header className="flex flex-col justify-between gap-2 lg:@min-[45rem]/page:flex-row">
                <Heading id={titleId} className="text-2xl font-semibold truncate transition-all duration-300 ease-in-out">
                    {title}
                </Heading>

                {(renderControls || actions) && (
                    <div className="relative flex max-w-full flex-wrap items-center justify-end gap-2 self-end @min-[30rem]/page:gap-4">
                        {renderControls && canGroup && <ResourceGroupingControl options={query.groupingOptions} value={query.grouping} onChange={query.setGrouping}/>}
                        {renderControls && canGroup && (hasLayoutSwitch || hasQueryControls) && <ControlsDivider/>}
                        {renderControls && layoutSwitch}
                        {renderControls && hasLayoutSwitch && hasQueryControls && <ControlsDivider/>}
                        {renderControls && hasQueryControls && (
                            <div className="flex gap-2 relative">
                                {showSearch && <ResourceSearch key={query.scopeKey} search={query.search} setSearch={query.setSearch}/>}
                                {showFilters && (
                                    <ResourceFilters
                                        key={`filters-${query.scopeKey}`}
                                        endpointKey={endpointKey}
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
                                        endpointKey={endpointKey}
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
                <ResourceFilterChips endpointKey={endpointKey} conditions={query.filterDraft}
                    appliedConditions={query.conditions} onRemove={query.removeFilterCondition}/>
            )}
        </>
    );
}
