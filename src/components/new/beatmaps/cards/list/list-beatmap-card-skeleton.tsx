const ListBeatmapCardSkeleton = () => (
    <div className="min-w-0 rounded-xl bg-tertiary-200 p-px dark:bg-tertiary-750">
        <div className="@container/list-card flex h-16 min-w-0 animate-pulse overflow-hidden rounded-xl bg-tertiary-50 dark:bg-tertiary-900">
            <div className="w-6 shrink-0 bg-tertiary-200 dark:bg-tertiary-750"/>
            <div className="hidden w-56 shrink-0 bg-tertiary-200 dark:bg-tertiary-750 @min-[64rem]/list-card:block"/>
            <div className="flex min-w-0 flex-1 flex-col justify-center gap-2 px-3 py-2 @min-[40rem]/list-card:px-4">
                <div className="flex items-center justify-between gap-3">
                    <div className="h-4 w-2/5 rounded-full bg-tertiary-200 dark:bg-tertiary-750"/>
                    <div className="h-4 w-1/4 rounded-full bg-tertiary-200 dark:bg-tertiary-750"/>
                </div>
                <div className="flex items-center justify-between gap-3">
                    <div className="h-3 w-1/3 rounded-full bg-tertiary-200 dark:bg-tertiary-750"/>
                    <div className="h-3 w-1/4 rounded-full bg-tertiary-200 dark:bg-tertiary-750"/>
                </div>
            </div>
            <div className="w-6 shrink-0 bg-tertiary-200 dark:bg-tertiary-750"/>
        </div>
    </div>
);

export default ListBeatmapCardSkeleton;
