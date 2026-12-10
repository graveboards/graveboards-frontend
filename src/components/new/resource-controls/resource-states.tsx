import type {FC} from "react";
import {Button} from "@/components/ui/button";
import {cn} from "@/lib/utils";

/** Shown in place of a list that has nothing to show. */
export const ResourceEmptyState: FC = () => (
    <div role="status" className="flex flex-col items-center justify-center py-12">
        <p className="text-center text-2xl font-semibold text-tertiary-400">No results found</p>
        <p className="text-center text-md text-muted-foreground text-tertiary-600 dark:text-tertiary-400">
            Try adjusting your search criteria or filters.
        </p>
    </div>
);

/** Shown in place of a list that could not be loaded at all. */
export const ResourceLoadError: FC<{onRetry?: () => void}> = ({onRetry}) => (
    <div role="alert" className="flex flex-col items-center gap-2 text-center text-primary-500">
        <p>Failed to load resources. Try adjusting your filters or retry shortly.</p>
        {onRetry && (
            <Button type="button" size="sm" rounded="lg" variant="clear" onClick={onRetry}>Retry</Button>
        )}
    </div>
);

/** Shown under resources that are still on screen after refreshing them failed. */
export const ResourceRefreshError: FC<{onRetry: () => void; className?: string}> = ({onRetry, className}) => (
    <div role="alert"
         className={cn("flex flex-wrap items-center justify-between gap-2 rounded-lg bg-tertiary-100 px-3 py-2 text-sm text-tertiary-700 dark:bg-tertiary-900 dark:text-tertiary-200", className)}>
        <span>These resources could not be refreshed.</span>
        <Button type="button" size="sm" rounded="lg" variant="clear" onClick={onRetry}>Retry</Button>
    </div>
);
