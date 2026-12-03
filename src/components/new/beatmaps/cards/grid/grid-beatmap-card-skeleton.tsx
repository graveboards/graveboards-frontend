const GridBeatmapCardSkeleton = () => (
    <div className="min-w-0 rounded-xl bg-tertiary-300 p-px dark:bg-tertiary-700">
        <div className="flex h-64 min-w-0 flex-col overflow-hidden rounded-xl bg-tertiary-100 dark:bg-tertiary-900">
            <div className="relative z-20 min-h-0 grow rounded-b-xl bg-tertiary-200 dark:bg-tertiary-750 animate-pulse"/>
            <div className="relative z-10 -mt-2 flex h-23 shrink-0 gap-3 bg-tertiary-100 p-2.5 pt-4.5 dark:bg-tertiary-900">
                <div className="size-10 shrink-0 animate-pulse rounded-full bg-tertiary-200 dark:bg-tertiary-750"/>
                <div className="min-w-0 flex-1 space-y-2 animate-pulse">
                    <div className="h-4 w-3/4 rounded bg-tertiary-200 dark:bg-tertiary-750"/>
                    <div className="h-3 w-1/2 rounded bg-tertiary-200 dark:bg-tertiary-750"/>
                </div>
            </div>
        </div>
    </div>
);

export default GridBeatmapCardSkeleton;
