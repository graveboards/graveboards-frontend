"use client";

import {
    type ComponentProps,
    type FC,
    type MouseEventHandler,
    type ReactNode,
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";
import Link from "next/link";
import {MdChevronLeft, MdChevronRight} from "react-icons/md";
import {cn} from "@/lib/utils";

interface PageTabsProps extends ComponentProps<"nav"> {
    scrollable?: boolean;
}

export const PageTabs: FC<PageTabsProps> = ({
    children,
    className,
    scrollable = true,
    ...props
}) => {
    const navRef = useRef<HTMLElement>(null);
    const scrollRef = useRef<HTMLDivElement>(null);
    const [hasOverflow, setHasOverflow] = useState(false);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);
    const getScrollBehavior = useCallback((): ScrollBehavior => (
        window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
    ), []);
    const updateScrollState = useCallback(() => {
        const element = scrollRef.current;

        if (!element) {
            return;
        }

        const maxScrollLeft = element.scrollWidth - element.clientWidth;

        setHasOverflow(maxScrollLeft > 1);
        setCanScrollLeft(element.scrollLeft > 1);
        setCanScrollRight(element.scrollLeft < maxScrollLeft - 1);
    }, []);
    const revealActiveTab = useCallback((behavior: ScrollBehavior) => {
        const element = scrollRef.current;
        const activeTab = element?.querySelector<HTMLElement>(
            '[data-page-tab][aria-current="page"], [data-page-tab][aria-pressed="true"]',
        );

        if (!element || !activeTab) {
            return;
        }

        const maxScrollLeft = element.scrollWidth - element.clientWidth;
        if (maxScrollLeft <= 1) {
            return;
        }

        const tabStart = activeTab.offsetLeft;
        const tabEnd = tabStart + activeTab.offsetWidth;
        const visibleStart = element.scrollLeft;
        const visibleEnd = visibleStart + element.clientWidth;

        if (tabStart < visibleStart || tabEnd > visibleEnd) {
            // Scroll directly to the tab's snap-start offset so mandatory snapping never pulls it back.
            element.scrollTo({behavior, left: Math.min(tabStart, maxScrollLeft)});
        }
    }, []);
    const scroll = (direction: -1 | 1) => {
        const element = scrollRef.current;

        if (!element) {
            return;
        }

        const tabs = Array.from(element.querySelectorAll<HTMLElement>("[data-page-tab]"));

        if (!tabs.length) {
            return;
        }

        const target = direction > 0
            ? tabs.find((tab) => (
                tab.offsetLeft > element.scrollLeft + 1
                && tab.offsetLeft + tab.offsetWidth > element.scrollLeft + element.clientWidth + 1
            )) ?? tabs[tabs.length - 1]
            : tabs.findLast((tab) => tab.offsetLeft <= element.scrollLeft - element.clientWidth)
                ?? tabs.findLast((tab) => tab.offsetLeft < element.scrollLeft - 1)
                ?? tabs[0];

        element.scrollTo({behavior: getScrollBehavior(), left: target.offsetLeft});
    };

    useEffect(() => {
        const nav = navRef.current;
        if (!nav) {
            return;
        }

        const root = document.documentElement;
        const updateNavHeight = () => root.style.setProperty("--page-tabs-height", `${nav.getBoundingClientRect().height}px`);
        const observer = new ResizeObserver(updateNavHeight);

        observer.observe(nav, {box: "border-box"});
        updateNavHeight();

        return () => {
            observer.disconnect();
            if (!document.querySelector("[data-page-tabs]")) {
                root.style.removeProperty("--page-tabs-height");
            }
        };
    }, []);

    useEffect(() => {
        if (!scrollable) {
            return;
        }

        const element = scrollRef.current;

        if (!element) {
            return;
        }

        const handleResize = () => {
            updateScrollState();
            revealActiveTab("auto");
        };
        const observer = new ResizeObserver(handleResize);

        observer.observe(element);
        element.querySelectorAll<HTMLElement>("[data-page-tab]").forEach((tab) => observer.observe(tab));
        updateScrollState();

        return () => observer.disconnect();
    }, [children, revealActiveTab, scrollable, updateScrollState]);

    useEffect(() => {
        if (!scrollable || !hasOverflow) {
            return;
        }

        revealActiveTab(getScrollBehavior());
    }, [children, getScrollBehavior, hasOverflow, revealActiveTab, scrollable]);

    return (
        <nav
            ref={navRef}
            data-page-tabs
            className={cn(
                "sticky top-[var(--topbar-height,5.5rem)] z-20 -mr-[var(--player-dock-right,0px)] flex flex-1 items-center justify-center border-b sm:top-[var(--topbar-height,7rem)]",
                "border-tertiary-200 bg-white backdrop-blur-sm",
                "dark:border-tertiary-800 dark:bg-transparent dark:backdrop-brightness-[0.1]",
                className,
            )}
            {...props}
        >
            {scrollable ? (
                <>
                    {hasOverflow && (
                        <button
                            aria-disabled={!canScrollLeft}
                            aria-label="Scroll tabs left"
                            className="flex h-8 w-7 shrink-0 items-center justify-center pb-2 text-tertiary-600 transition-colors hover:text-primary-500 aria-disabled:cursor-default aria-disabled:opacity-30 aria-disabled:hover:text-tertiary-600 dark:text-tertiary-400 dark:aria-disabled:hover:text-tertiary-400"
                            onClick={() => {
                                if (canScrollLeft) scroll(-1);
                            }}
                            type="button"
                        >
                            <MdChevronLeft className="size-6"/>
                        </button>
                    )}

                    <div
                        className={cn(
                            "relative -mb-1 flex min-w-0 flex-1 snap-x snap-mandatory items-center gap-6 overflow-x-auto scroll-smooth pb-1 [scrollbar-width:none] motion-reduce:scroll-auto [&::-webkit-scrollbar]:hidden",
                            hasOverflow ? "justify-start" : "justify-center",
                        )}
                        onScroll={updateScrollState}
                        ref={scrollRef}
                    >
                        {children}
                    </div>

                    {hasOverflow && (
                        <button
                            aria-disabled={!canScrollRight}
                            aria-label="Scroll tabs right"
                            className="flex h-8 w-7 shrink-0 items-center justify-center pb-2 text-tertiary-600 transition-colors hover:text-primary-500 aria-disabled:cursor-default aria-disabled:opacity-30 aria-disabled:hover:text-tertiary-600 dark:text-tertiary-400 dark:aria-disabled:hover:text-tertiary-400"
                            onClick={() => {
                                if (canScrollRight) scroll(1);
                            }}
                            type="button"
                        >
                            <MdChevronRight className="size-6"/>
                        </button>
                    )}
                </>
            ) : children}
        </nav>
    );
};

interface PageTabProps {
    children: ReactNode;
    className?: string;
    href?: string;
    isActive: boolean;
    onClick?: MouseEventHandler<HTMLButtonElement>;
    rel?: string;
    target?: string;
}

export const PageTab: FC<PageTabProps> = ({
    children,
    className,
    href,
    isActive,
    onClick,
    rel,
    target,
}) => {
    const tabClassName = cn(
        "group relative flex h-8 shrink-0 snap-start cursor-pointer items-center",
        "transition-colors duration-300 ease-in-out",
        isActive
            ? "text-primary-500 dark:text-primary-400 dark:hover:text-primary-300"
            : "text-tertiary-600 hover:text-tertiary-800 dark:text-tertiary-400 dark:hover:text-tertiary-200",
        className,
    );
    const content = (
        <>
            {children}
            <span
                aria-hidden="true"
                className={cn(
                    "absolute inset-x-0 -bottom-0.75 h-1.25 origin-center scale-x-0 rounded-full",
                    "transform-gpu transition-[transform,background-color] duration-300 ease-in-out",
                    "group-hover:scale-x-100",
                    isActive ? "scale-x-100 bg-primary-500" : "bg-tertiary-700",
                )}
            />
        </>
    );

    if (href) {
        return (
            <Link
                aria-current={isActive ? "page" : undefined}
                className={tabClassName}
                data-page-tab
                href={href}
                rel={rel}
                target={target}
            >
                {content}
            </Link>
        );
    }

    return (
        <button
            aria-pressed={isActive}
            className={tabClassName}
            data-page-tab
            onClick={onClick}
            type="button"
        >
            {content}
        </button>
    );
};
