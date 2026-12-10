"use client";

import {Fragment, useEffect, useState, type Key, type ReactNode} from "react";
import {MdChevronLeft, MdChevronRight} from "react-icons/md";
import {Button} from "@/components/ui/button";
import {ResourceGroup} from "./resource-grouping";
import {resolveInfiniteParams, type InfiniteParams} from "@/hooks/use-swr-infinite-wrapper";
import {getAPIPageIdentity} from "@/hooks/use-swr-page-wrapper";
import {GROUPS_PAGE_SIZE, useResourceGroups, useResourceGroupItems, type GroupingRequest, type ResourceGroupSummary} from "@/hooks/use-resource-groups";
import type {EndpointDefinition, EndpointKey, EndpointSpecification} from "@/types/endpoints";
import type {GroupingOption} from "./grouping";

type Props<K extends EndpointKey> = {
    endpoint: EndpointDefinition<K>;
    params: InfiniteParams<K>;
    grouping: GroupingOption;
    className: string;
    loader: ReactNode;
    itemKey: (item: EndpointSpecification[K]["page"][number], index: number) => Key;
    renderItem: (item: EndpointSpecification[K]["page"][number]) => ReactNode;
    emptyState?: ReactNode;
    groupHeadingLevel?: 2 | 3;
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
    const {endpoint, params, grouping, emptyState} = props;
    const [context] = useState<GroupingRequest>(() => ({
        id: grouping.id, reference: getGroupingReference(), timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    }));
    const [page, setPage] = useState(0);
    const {data, error, isLoading, isValidating, mutate} = useResourceGroups(endpoint, params, context, page);
    const pageCount = Math.max(1, Math.ceil((data?.total_groups ?? 0) / GROUPS_PAGE_SIZE));
    useEffect(() => {
        if (data && page >= pageCount) setPage(pageCount - 1);
    }, [data, page, pageCount]);

    return <div className="flex min-w-0 flex-col gap-4" aria-busy={isLoading}>
        {error && <GroupError onRetry={() => void mutate()}/>}
        {isLoading && <GroupsSkeleton className={props.className} loader={props.loader}/>}
        {data && <>
            {data.groups.map(group => <ResourceGroup key={JSON.stringify(group.key)} title={group.label} count={group.count}
                headingLevel={props.groupHeadingLevel}>
                <GroupItems {...props} context={context} group={group}/>
            </ResourceGroup>)}
            {data.total_items === 0 && (emptyState ?? <p className="py-12 text-center text-tertiary-500">No results found</p>)}
            {pageCount > 1 && <GroupPagination label="Groups" page={page} pageCount={pageCount}
                disabled={isValidating} onChange={setPage}/>}
        </>}
    </div>;
}

function GroupItems<K extends EndpointKey>({endpoint, params, context, group, className, loader, itemKey, renderItem}: Props<K> & {
    context: GroupingRequest; group: ResourceGroupSummary;
}) {
    const [page, setPage] = useState(0);
    const {data, error, isLoading, isValidating, mutate} = useResourceGroupItems(endpoint, params, context, page, group.key);
    const limit = resolveInfiniteParams(endpoint, params).limit;
    const pageCount = Math.max(1, Math.ceil((data?.totalCount ?? group.count) / limit));
    useEffect(() => {
        if (data && page >= pageCount) setPage(pageCount - 1);
    }, [data, page, pageCount]);

    return <div className="flex min-w-0 flex-col gap-4" aria-busy={isLoading}>
        {error && <GroupError onRetry={() => void mutate()}/>}
        <div className={className}>
            {isLoading ? loader : <div role="list" className="contents">
                {data?.items.map((item, index) => <div key={itemKey(item, page * limit + index)} role="listitem" className="contents">
                    {renderItem(item)}
                </div>)}
            </div>}
        </div>
        {pageCount > 1 && <GroupPagination label={group.label} page={page} pageCount={pageCount}
            disabled={isLoading || isValidating} onChange={setPage}/>}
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

function GroupError({onRetry}: {onRetry: () => void}) {
    return <div role="alert" className="flex items-center justify-between gap-2 text-sm text-primary-500">
        <span>Failed to load grouped resources.</span>
        <Button type="button" size="sm" variant="clear" onClick={onRetry}>Retry</Button>
    </div>;
}

function GroupPagination({label, page, pageCount, disabled, onChange}: {
    label: string; page: number; pageCount: number; disabled: boolean; onChange: (page: number) => void;
}) {
    return <nav aria-label={`${label} pagination`} className="flex items-center justify-end gap-2">
        <span aria-live="polite" className="text-sm text-tertiary-500">Page {page + 1} of {pageCount}</span>
        <Button type="button" variant="clear" size="sm" aria-label={`Previous page of ${label}`}
            disabled={disabled || page === 0} onClick={() => onChange(page - 1)}><MdChevronLeft className="size-5"/></Button>
        <Button type="button" variant="clear" size="sm" aria-label={`Next page of ${label}`}
            disabled={disabled || page >= pageCount - 1} onClick={() => onChange(page + 1)}><MdChevronRight className="size-5"/></Button>
    </nav>;
}
