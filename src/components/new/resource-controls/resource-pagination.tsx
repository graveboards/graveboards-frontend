import type {FC} from "react";
import {MdChevronLeft, MdChevronRight, MdMoreHoriz} from "react-icons/md";
import {Button} from "@/components/ui/button";

type PageToken = number | "start-ellipsis" | "end-ellipsis";

export const PAGE_NUMBER_FORMATTER = new Intl.NumberFormat("en-US");

const range = (start: number, end: number): number[] => (
    Array.from({length: Math.max(0, end - start + 1)}, (_, index) => start + index)
);

const getPageTokens = (currentPage: number, pageCount: number, siblingCount: number): PageToken[] => {
    const safeSiblingCount = Number.isFinite(siblingCount)
        ? Math.max(0, Math.floor(siblingCount))
        : 1;
    const visibleSlotCount = safeSiblingCount * 2 + 5;

    if (pageCount <= visibleSlotCount) {
        return range(1, pageCount);
    }

    const leftSibling = Math.max(currentPage - safeSiblingCount, 1);
    const rightSibling = Math.min(currentPage + safeSiblingCount, pageCount);
    const showLeftEllipsis = leftSibling > 2;
    const showRightEllipsis = rightSibling < pageCount - 1;

    if (!showLeftEllipsis && showRightEllipsis) {
        const leftPageCount = 3 + safeSiblingCount * 2;
        return [...range(1, leftPageCount), "end-ellipsis", pageCount];
    }

    if (showLeftEllipsis && !showRightEllipsis) {
        const rightPageCount = 3 + safeSiblingCount * 2;
        return [1, "start-ellipsis", ...range(pageCount - rightPageCount + 1, pageCount)];
    }

    return [
        1,
        "start-ellipsis",
        ...range(leftSibling, rightSibling),
        "end-ellipsis",
        pageCount,
    ];
};

/** "Showing 1-12 of 40", or "Showing groups 1-10 of 23" when what is counted needs saying. */
export const formatPageSummary = (first: number, last: number, total?: number, noun?: string): string => {
    const shown = `Showing ${noun ? `${noun} ` : ""}${PAGE_NUMBER_FORMATTER.format(first)}-${PAGE_NUMBER_FORMATTER.format(last)}`;
    return total === undefined ? shown : `${shown} of ${PAGE_NUMBER_FORMATTER.format(total)}`;
};

interface ResourcePaginationProps {
    /** What is being paged, for assistive technology: "Latest Beatmapsets", "Groups". */
    label: string;
    /** The current page, starting at 1. */
    page: number;
    /** Left out while the number of pages is not known; the pager then only steps. */
    pageCount?: number;
    /** Whether a further page exists; only needed while `pageCount` is not known. */
    hasNextPage?: boolean;
    /** What the current page shows, such as "Showing 1-12 of 40". */
    summary: string;
    disabled?: boolean;
    siblingCount?: number;
    onChange: (page: number) => void;
}

/** The pager under every paged set of resources: a summary, previous and next, and the page numbers. */
export const ResourcePagination: FC<ResourcePaginationProps> = ({
    label, page, pageCount, hasNextPage = false, summary, disabled = false, siblingCount = 1, onChange,
}) => {
    const canGoPrevious = page > 1;
    const canGoNext = pageCount === undefined ? hasNextPage : page < pageCount;
    const pageTokens = pageCount === undefined ? [] : getPageTokens(page, pageCount, siblingCount);

    return (
        <nav aria-label={`${label} pagination`}
             className="flex flex-col items-center justify-between gap-3 @min-[30rem]/page:flex-row">
            <p className="text-sm text-tertiary-600" aria-live="polite">
                {summary}
            </p>

            <div className="flex max-w-full items-center gap-1 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                <Button
                    type="button"
                    size="sm"
                    rounded="lg"
                    variant="clear"
                    onClick={() => onChange(page - 1)}
                    disabled={!canGoPrevious || disabled}
                    aria-label="Go to previous page"
                    className="px-2 disabled:cursor-not-allowed disabled:opacity-40"
                >
                    <MdChevronLeft className="size-5"/>
                    <span className="hidden @min-[30rem]/page:inline">Previous</span>
                </Button>

                {pageTokens.map((token) => (
                    typeof token === "number" ? (
                        <Button
                            key={token}
                            type="button"
                            size="sm"
                            rounded="lg"
                            variant={token === page ? "fill" : "clear"}
                            onClick={() => onChange(token)}
                            disabled={disabled}
                            aria-label={`Go to page ${token}`}
                            aria-current={token === page ? "page" : undefined}
                            className="min-w-8 px-2 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            {PAGE_NUMBER_FORMATTER.format(token)}
                        </Button>
                    ) : (
                        <span
                            key={token}
                            aria-hidden="true"
                            className="flex size-8 items-center justify-center text-tertiary-600"
                        >
                            <MdMoreHoriz className="size-5"/>
                        </span>
                    )
                ))}

                {pageCount === undefined && (
                    <span className="px-2 text-sm font-medium text-tertiary-600 dark:text-tertiary-300">
                        Page {PAGE_NUMBER_FORMATTER.format(page)}
                    </span>
                )}

                <Button
                    type="button"
                    size="sm"
                    rounded="lg"
                    variant="clear"
                    onClick={() => onChange(page + 1)}
                    disabled={!canGoNext || disabled}
                    aria-label="Go to next page"
                    className="px-2 disabled:cursor-not-allowed disabled:opacity-40"
                >
                    <span className="hidden @min-[30rem]/page:inline">Next</span>
                    <MdChevronRight className="size-5"/>
                </Button>
            </div>
        </nav>
    );
};
