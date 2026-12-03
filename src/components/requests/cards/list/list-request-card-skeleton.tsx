const ListRequestCardSkeleton = () => (
    <div className="@container/list-card flex h-16 min-w-0 animate-pulse overflow-hidden rounded-xl bg-tertiary-50 dark:bg-tertiary-900">
        <div className="hidden w-56 shrink-0 bg-tertiary-200 dark:bg-tertiary-750 @min-[64rem]/list-card:block"/>
        <div className="flex min-w-0 flex-1 items-center gap-2 px-3 py-2 @min-[40rem]/list-card:gap-4 @min-[40rem]/list-card:px-4">
            <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="h-4 w-3/4 rounded-full bg-tertiary-200 dark:bg-tertiary-750"/>
                <div className="h-3 w-1/2 rounded-full bg-tertiary-200 dark:bg-tertiary-750"/>
            </div>
            <div className="hidden w-20 flex-col gap-2 @min-[64rem]/list-card:flex">
                <div className="h-3 rounded-full bg-tertiary-200 dark:bg-tertiary-750"/>
                <div className="h-3 w-3/4 rounded-full bg-tertiary-200 dark:bg-tertiary-750"/>
            </div>
            <div className="size-9 shrink-0 rounded-md bg-tertiary-200 dark:bg-tertiary-750"/>
        </div>
        <div className="w-6 shrink-0 bg-tertiary-200 dark:bg-tertiary-750"/>
    </div>
);

export default ListRequestCardSkeleton;
