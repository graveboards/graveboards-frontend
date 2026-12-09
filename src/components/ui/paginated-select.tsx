"use client";

import type {ComponentProps, ReactNode} from "react";
import {Select, SelectAction, SelectContent, SelectLabel, SelectSeparator} from "./select";

type SingleSelectProps = Omit<Extract<ComponentProps<typeof Select>, {expandableGroups: true}>, "expandableGroups">;
type MultipleSelectProps = Extract<ComponentProps<typeof Select>, {multiple: true}>;

type PaginatedSelectProps = (SingleSelectProps | MultipleSelectProps) & {
    trigger: ReactNode;
    contentProps?: ComponentProps<typeof SelectContent>;
    hasMore: boolean;
    isLoading: boolean;
    isLoadingMore: boolean;
    isEmpty: boolean;
    /** Shown in the open list when there is nothing to pick. */
    emptyMessage?: ReactNode;
    hasError: boolean;
    onLoadMore: () => void;
    onRetry: () => void;
};

export function PaginatedSelect({
    trigger, children, contentProps, hasMore, isLoading, isLoadingMore, isEmpty, emptyMessage = "No options available.", hasError,
    onLoadMore, onRetry, ...selectProps
}: PaginatedSelectProps) {
    return (
        <Select {...selectProps} expandableGroups>
            {trigger}
            <SelectContent {...contentProps}>
                {children}
                {isLoading && <SelectLabel>Loading…</SelectLabel>}
                {!isLoading && !hasError && isEmpty && <SelectLabel>{emptyMessage}</SelectLabel>}
                {hasError ? (
                    <>
                        <SelectSeparator/>
                        <SelectLabel>Could not load options.</SelectLabel>
                        <SelectAction disabled={isLoadingMore} onSelect={onRetry}>Retry</SelectAction>
                    </>
                ) : hasMore && !isLoading && (
                    <>
                        <SelectSeparator/>
                        <SelectAction disabled={isLoadingMore} onSelect={onLoadMore}>
                            {isLoadingMore ? "Loading…" : "Load More"}
                        </SelectAction>
                    </>
                )}
            </SelectContent>
        </Select>
    );
}
