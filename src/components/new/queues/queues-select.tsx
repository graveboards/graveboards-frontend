"use client";

import React, {FC, useEffect, useRef, useState} from "react";
import QueueChip from "@/components/new/queues/queue-chip";
import type {Queue} from "@/types/queue";
import {usePathname} from "next/navigation";
import useSWR from "swr";
import {fetcher} from "@/utils/fetcher";
import {SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select";
import {PaginatedSelect} from "@/components/ui/paginated-select";
import {useAPIInfinite} from "@/hooks/use-swr-infinite-wrapper";
import {QueuesEndpoint} from "@/types/endpoints";
import {API_URL} from "@/lib/constants";
import {useAuth} from "@/context/auth-context";

interface SelectQueuesProps {
    maxSelections?: number;
    value?: Queue[];
    autoSelectRouteQueue?: boolean;
    onRouteQueueInitialized?: (queueId: string) => void;
    onSelect: (queues: Queue[]) => void;
    /** Ties the picker to a visible label and help text. */
    labelledBy?: string;
    describedBy?: string;
}

const QueuesSelect: FC<SelectQueuesProps> = ({
    maxSelections = 3,
    value,
    autoSelectRouteQueue = true,
    onRouteQueueInitialized,
    onSelect,
    labelledBy,
    describedBy,
}) => {
    const {isAuthenticated, isLoading: authLoading} = useAuth();
    const canFetchQueues = isAuthenticated && !authLoading;
    const pathname = usePathname();
    const queueId = pathname.match(/^\/queues\/(\d+)(?:\/|$)/)?.[1] ?? "1";
    const initializedQueueId = useRef<string | undefined>(undefined);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const [container, setContainer] = useState<HTMLDivElement | null>(null);
    const [uncontrolledSelected, setUncontrolledSelected] = useState<Queue[]>([]);
    const selected = value ?? uncontrolledSelected;

    const updateSelected = (next: Queue[]) => {
        if (value === undefined) setUncontrolledSelected(next);
        onSelect(next);
    };

    const {items: queues, isReachingEnd, isLoading, isValidating, error, mutate, setSize} = useAPIInfinite(
        QueuesEndpoint,
        {filters: {is_open: {eq: true}}},
        undefined,
        undefined,
        canFetchQueues,
    );
    const {data: queue} = useSWR<Queue>(
        canFetchQueues ? `${API_URL}/queues/${queueId}?include[user_profile]=true` : null,
        fetcher,
    );

    useEffect(() => {
        if (!queue) return;
        if (autoSelectRouteQueue && initializedQueueId.current !== queueId) {
            initializedQueueId.current = queueId;
            const initialSelection = queue.is_open ? [queue] : [];
            if (value === undefined) setUncontrolledSelected(initialSelection);
            onSelect(initialSelection);
            onRouteQueueInitialized?.(queueId);
            return;
        }
        if (!queue.is_open && selected.some(item => item.id === queue.id)) {
            const next = selected.filter(item => item.id !== queue.id);
            if (value === undefined) setUncontrolledSelected(next);
            onSelect(next);
        }
    }, [queue, queueId, selected, value, autoSelectRouteQueue, onRouteQueueInitialized, onSelect]);

    // Keep a preselected queue available even when it is outside the loaded pages.
    const availableQueues = new Map(queues.map(item => [String(item.id), item]));
    for (const item of selected) {
        if (!availableQueues.has(String(item.id))) availableQueues.set(String(item.id), item);
    }
    if (queue && !queue.is_open) availableQueues.delete(String(queue.id));
    const selectedValues = selected.map(item => String(item.id));
    const handleSelect = (values: string[]) => {
        if (values.length > maxSelections) return;
        const next = values.flatMap(v => {
            const item = availableQueues.get(v);
            return item ? [item] : [];
        });
        updateSelected(next);
    };
    const handleRemove = (item: Queue) => {
        handleSelect(selectedValues.filter(value => value !== String(item.id)));
        triggerRef.current?.focus();
    };

    return (
        <div ref={setContainer} className="flex min-w-0 flex-col gap-2">
            <PaginatedSelect multiple value={selectedValues} onValueChange={handleSelect}
                hasMore={!isReachingEnd} isLoading={isLoading} isLoadingMore={isValidating}
                isEmpty={!availableQueues.size} emptyMessage="No queues are open for requests right now."
                hasError={Boolean(error)}
                onLoadMore={() => void setSize(size => size + 1)} onRetry={() => void mutate()}
                contentProps={{container, collisionPadding: 12, className: "max-h-[min(19.25rem,var(--radix-dropdown-menu-content-available-height))]"}}
                trigger={<SelectTrigger ref={triggerRef} aria-label={labelledBy ? undefined : "Select queues"} aria-labelledby={labelledBy} aria-describedby={describedBy} className="w-full text-base"
                    chips={selected.length ? (
                        <ul aria-label="Selected queues" className="flex flex-wrap gap-1.5">
                            {selected.map(item => (
                                <li key={item.id} className="max-w-full"><QueueChip queue={item} removeQueue={handleRemove}/></li>
                            ))}
                        </ul>
                    ) : null}>
                    <SelectValue placeholder="Select queues"/>
                </SelectTrigger>}>
                {Array.from(availableQueues.values(), item => (
                    <SelectItem key={item.id} value={String(item.id)} textValue={item.name}
                        disabled={selected.length >= maxSelections && !selectedValues.includes(String(item.id))}>
                        <span className="flex min-w-0 items-center gap-1.5">
                            <span className="size-4 shrink-0 rounded-full bg-gray-500 bg-cover" aria-hidden="true"
                                style={item.user_profile?.avatar_url ? {backgroundImage: `url(${item.user_profile.avatar_url})`} : undefined}/>
                            <span className="truncate">{item.name}</span>
                        </span>
                    </SelectItem>
                ))}
            </PaginatedSelect>
        </div>
    );
};

export default QueuesSelect;
