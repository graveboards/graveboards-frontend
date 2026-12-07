"use client";

import {Fragment, useEffect, useState, type Key, type ReactNode} from "react";
import {ResourceGroup} from "./resource-grouping";
import {PagedResourceItems} from "./paged-resource-items";
import {formatPageSummary, ResourcePagination} from "./resource-pagination";
import {ResourceEmptyState, ResourceLoadError} from "./resource-states";
import type {InfiniteParams} from "@/hooks/use-swr-infinite-wrapper";
import {getAPIPageIdentity} from "@/hooks/use-swr-page-wrapper";
import {GROUPS_PAGE_SIZE, useResourceGroups, type GroupingRequest} from "@/hooks/use-resource-groups";
import type {EndpointDefinition, EndpointKey} from "@/types/endpoints";
import type {ResourceItem} from "./resource-list-props";
import type {GroupingOption} from "./grouping";

type Props<K extends EndpointKey> = {
    endpoint: EndpointDefinition<K>;
    params: InfiniteParams<K>;
    grouping: GroupingOption;
    className: string;
    loader: ReactNode;
    itemKey: (item: ResourceItem<K>, index: number) => Key;
    renderItem: (item: ResourceItem<K>) => ReactNode;
    emptyState?: ReactNode;
};

function getGroupingReference(): string {
    // Date groups use calendar days. Remounting within the same day must keep the SWR key stable.
    const day = new Date();
    day.setHours(0, 0, 0, 0);
    return day.toISOString();
}

export function ServerGroupedResources<K extends EndpointKey>(props: Props<K>) {
    // Changing the query resets group pages; the date anchor stays stable within the local day.
    const identity = JSON.stringify([getAPIPageIdentity(props.endpoint, props.params), props.grouping.id]);
    return <GroupedResources key={identity} {...props}/>;
}

function GroupedResources<K extends EndpointKey>(props: Props<K>) {
    const {endpoint, params, grouping, className, loader, itemKey, renderItem, emptyState} = props;
    const [context] = useState<GroupingRequest>(() => ({
        id: grouping.id, reference: getGroupingReference(), timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    }));
    const [page, setPage] = useState(1);
    const {data, error, isLoading, isValidating, mutate} = useResourceGroups(endpoint, params, context, page - 1);
    const pageCount = Math.max(1, Math.ceil((data?.total_groups ?? 0) / GROUPS_PAGE_SIZE));
    useEffect(() => {
        if (data && page > pageCount) setPage(pageCount);
    }, [data, page, pageCount]);
    const firstGroup = (page - 1) * GROUPS_PAGE_SIZE + 1;

    return <div className="flex min-w-0 flex-col gap-4" aria-busy={isLoading}>
        {error && <ResourceLoadError onRetry={() => void mutate()}/>}
        {isLoading && <GroupsSkeleton className={className} loader={loader}/>}
        {data && <>
            {data.groups.map(group => <ResourceGroup key={JSON.stringify(group.key)} title={group.label} count={group.count}>
                {/* A group that has just lost its last member says nothing until the groups reload. */}
                <PagedResourceItems title={group.label} endpoint={endpoint} params={params}
                    group={{grouping: context, key: group.key}} totalCount={group.count} hideSinglePage
                    className={className} loader={loader} itemKey={itemKey} renderItem={renderItem} emptyState={null}/>
            </ResourceGroup>)}
            {data.total_items === 0 && (emptyState ?? <ResourceEmptyState/>)}
            {pageCount > 1 && <ResourcePagination label="Groups" page={page} pageCount={pageCount} disabled={isValidating}
                summary={formatPageSummary(firstGroup, firstGroup + data.groups.length - 1, data.total_groups, "groups")}
                onChange={setPage}/>}
        </>}
    </div>;
}

const SKELETON_GROUPS = 2;
const SKELETON_ITEMS_PER_GROUP = 3;

function GroupsSkeleton({className, loader}: {className: string; loader: ReactNode}) {
    // Mirrors ResourceGroup's header so the real groups replace it without shifting the page.
    return <div role="status" aria-label="Loading groups" className="flex min-w-0 flex-col gap-4">
        {Array.from({length: SKELETON_GROUPS}, (_, group) => <section key={group} className="flex min-w-0 flex-col gap-4">
            <div className="flex items-center justify-between gap-2 p-2.5 animate-pulse" aria-hidden="true">
                <span className="flex h-8 min-w-0 items-center gap-2">
                    <span className="h-7 w-40 rounded-full bg-tertiary-200 dark:bg-tertiary-750"/>
                    <span className="h-4 w-8 rounded-full bg-tertiary-200 dark:bg-tertiary-750"/>
                </span>
                <span className="size-5 shrink-0 rounded-full bg-tertiary-200 dark:bg-tertiary-750"/>
            </div>
            <div className={className} aria-hidden="true">
                {Array.from({length: SKELETON_ITEMS_PER_GROUP}, (_, item) => <Fragment key={item}>{loader}</Fragment>)}
            </div>
        </section>)}
    </div>;
}
