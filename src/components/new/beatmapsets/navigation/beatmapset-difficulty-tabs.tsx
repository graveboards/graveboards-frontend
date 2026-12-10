"use client";

import React, {
    type MouseEventHandler,
    type ReactNode,
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";
import Link from "next/link";
import {MdChevronLeft, MdChevronRight} from "react-icons/md";
import {PageTabs} from "@/components/new/layout/page-tabs";
import BeatmapsetDifficultiesDropdown from "@/components/new/beatmapsets/navigation/beatmapset-difficulties-dropdown";
import RulesetIcon from "@/components/new/icons/rulesets";
import {cn} from "@/lib/utils";
import {ColorUtils} from "@/utils/color-utils";
import {getBeatmapPath} from "@/utils/beatmap-utils";
import type {BeatmapSnapshot} from "@/types/beatmap";

interface BeatmapsetDifficultyTabsProps {
    activeBeatmapId?: number;
    activeSnapshotNumber?: number;
    beatmaps: BeatmapSnapshot[];
    beatmapsetId: number;
    histories: Record<number, BeatmapSnapshot[]>;
    onSelectBeatmap: (beatmap: BeatmapSnapshot) => void;
}

interface BeatmapTabProps {
    "aria-label"?: string;
    children: ReactNode;
    className?: string;
    darkUnderlineColor?: string;
    href: string;
    isActive: boolean;
    onClick: MouseEventHandler<HTMLAnchorElement>;
    title?: string;
    underlineColor?: string;
}

const DIFFICULTY_TAB_WIDTH = 28;
const SCROLL_BUTTONS_WIDTH = 56;

const BeatmapTab = ({
    "aria-label": ariaLabel,
    children,
    className,
    darkUnderlineColor,
    href,
    isActive,
    onClick,
    title,
    underlineColor,
}: BeatmapTabProps) => (
    <Link
        aria-current={isActive ? "page" : undefined}
        aria-label={ariaLabel}
        className={cn(
            "group relative flex h-8 shrink-0 cursor-pointer items-center transition-colors duration-300 ease-in-out",
            isActive
                ? "text-primary-500 dark:hover:text-primary-400"
                : "text-tertiary-400 hover:text-tertiary-600 dark:text-tertiary-600",
            className,
        )}
        href={href}
        onClick={onClick}
        title={title}
    >
        {children}
        <span
            aria-hidden="true"
            className={cn(
                "absolute inset-x-0.5 -bottom-0.75 h-1.25 origin-center scale-x-0 rounded-full",
                "transition-[scale,background-color] duration-300 ease-in-out group-hover:scale-x-100",
                isActive
                    ? "scale-x-100 bg-(--underline-color) dark:bg-(--underline-dark-color)"
                    : "bg-tertiary-700",
            )}
            style={isActive && underlineColor ? {
                "--underline-color": underlineColor,
                "--underline-dark-color": darkUnderlineColor ?? underlineColor,
            } as React.CSSProperties : undefined}
        />
    </Link>
);

const BeatmapsetDifficultyTabs = ({
    activeBeatmapId,
    activeSnapshotNumber,
    beatmaps,
    beatmapsetId,
    histories,
    onSelectBeatmap,
}: BeatmapsetDifficultyTabsProps) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const scrollRef = useRef<HTMLDivElement>(null);
    const [hasOverflow, setHasOverflow] = useState(false);
    const [scrollViewportWidth, setScrollViewportWidth] = useState<number>();
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);
    const updateScrollState = useCallback(() => {
        const element = scrollRef.current;

        if (!element) {
            return;
        }

        const maxScrollLeft = element.scrollWidth - element.clientWidth;

        setCanScrollLeft(element.scrollLeft > 1);
        setCanScrollRight(element.scrollLeft < maxScrollLeft - 1);
    }, []);
    const updateLayout = useCallback(() => {
        const container = containerRef.current;
        const dropdown = dropdownRef.current;

        if (!container || !dropdown) {
            return;
        }

        const styles = window.getComputedStyle(container);
        const contentWidth = container.clientWidth
            - Number.parseFloat(styles.paddingLeft)
            - Number.parseFloat(styles.paddingRight);
        const availableWidth = contentWidth - dropdown.offsetWidth;
        const tabsWidth = beatmaps.length * DIFFICULTY_TAB_WIDTH;
        const nextHasOverflow = tabsWidth > availableWidth;
        const availableScrollWidth = nextHasOverflow
            ? availableWidth - SCROLL_BUTTONS_WIDTH
            : availableWidth;
        const nextViewportWidth = nextHasOverflow
            ? Math.max(
                DIFFICULTY_TAB_WIDTH,
                Math.floor(availableScrollWidth / DIFFICULTY_TAB_WIDTH) * DIFFICULTY_TAB_WIDTH,
            )
            : undefined;

        setHasOverflow(nextHasOverflow);
        setScrollViewportWidth(nextViewportWidth);
        window.requestAnimationFrame(updateScrollState);
    }, [beatmaps.length, updateScrollState]);
    const scroll = (direction: -1 | 1) => {
        const element = scrollRef.current;

        if (!element) {
            return;
        }

        element.scrollBy({
            behavior: "smooth",
            left: direction * Math.max(DIFFICULTY_TAB_WIDTH, element.clientWidth),
        });
    };

    useEffect(() => {
        const container = containerRef.current;
        const dropdown = dropdownRef.current;

        if (!container || !dropdown) {
            return;
        }

        const observer = new ResizeObserver(updateLayout);

        observer.observe(container);
        observer.observe(dropdown);
        updateLayout();

        return () => observer.disconnect();
    }, [updateLayout]);

    useEffect(() => {
        const element = scrollRef.current;
        const activeIndex = beatmaps.findIndex((beatmap) => (
            (beatmap.beatmap_id ?? beatmap.id) === activeBeatmapId
        ));

        if (!element || activeIndex < 0 || !hasOverflow) {
            return;
        }

        const itemStart = activeIndex * DIFFICULTY_TAB_WIDTH;
        const itemEnd = itemStart + DIFFICULTY_TAB_WIDTH;
        const visibleStart = element.scrollLeft;
        const visibleEnd = visibleStart + element.clientWidth;

        if (itemStart < visibleStart) {
            element.scrollTo({behavior: "smooth", left: itemStart});
        } else if (itemEnd > visibleEnd) {
            element.scrollTo({
                behavior: "smooth",
                left: itemEnd - element.clientWidth,
            });
        }
    }, [activeBeatmapId, beatmaps, hasOverflow, scrollViewportWidth]);

    return (
        <PageTabs aria-label="Beatmaps" className="static z-auto" scrollable={false}>
            <div className="container mx-auto flex min-w-0 items-start px-4" ref={containerRef}>
                <div className="shrink-0" ref={dropdownRef}>
                    <BeatmapsetDifficultiesDropdown
                        activeBeatmapId={activeBeatmapId}
                        activeSnapshotNumber={activeSnapshotNumber}
                        beatmaps={beatmaps}
                        beatmapsetId={beatmapsetId}
                        histories={histories}
                        onSelectBeatmap={onSelectBeatmap}
                    />
                </div>

                {hasOverflow && (
                    <button
                        aria-label="Scroll difficulties left"
                        className="flex h-8 w-7 shrink-0 items-center justify-center pb-2 text-tertiary-600 transition-colors hover:text-primary-500 disabled:cursor-default disabled:opacity-30 dark:text-tertiary-400"
                        disabled={!canScrollLeft}
                        onClick={() => scroll(-1)}
                        type="button"
                    >
                        <MdChevronLeft className="size-6"/>
                    </button>
                )}

                <div
                    className={cn(
                        "-mb-1 flex min-w-0 snap-x snap-mandatory items-start overflow-x-auto scroll-smooth pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
                        hasOverflow ? "shrink-0" : "flex-1",
                    )}
                    onScroll={updateScrollState}
                    ref={scrollRef}
                    style={hasOverflow ? {width: scrollViewportWidth} : undefined}
                >
                    {beatmaps.map((beatmap) => {
                        const color = ColorUtils.forStarRating(beatmap.difficulty_rating);
                        const darkColor = ColorUtils.forStarRatingDark(beatmap.difficulty_rating);
                        const beatmapId = beatmap.beatmap_id ?? beatmap.id;
                        const isActive = beatmapId === activeBeatmapId;

                        return (
                            <BeatmapTab
                                aria-label={`${beatmap.version} (${beatmap.difficulty_rating.toFixed(2)} stars)`}
                                className="w-7 snap-start justify-center pb-2"
                                darkUnderlineColor={darkColor}
                                href={getBeatmapPath(beatmap, beatmapsetId)}
                                isActive={isActive}
                                key={beatmapId}
                                onClick={(event) => {
                                    if (!event.ctrlKey && !event.metaKey && !event.shiftKey && event.button === 0) {
                                        event.preventDefault();
                                        onSelectBeatmap(beatmap);
                                    }
                                }}
                                title={`${beatmap.version} (★ ${beatmap.difficulty_rating.toFixed(2)})`}
                                underlineColor={color}
                            >
                                <span
                                    className={cn(
                                        "text-2xl text-(--ruleset-color) transition-opacity duration-300 ease-in-out dark:text-(--ruleset-dark-color)",
                                        isActive ? "opacity-100" : "opacity-45 group-hover:opacity-100",
                                    )}
                                    style={{
                                        "--ruleset-color": color,
                                        "--ruleset-dark-color": darkColor,
                                    } as React.CSSProperties}
                                >
                                    <RulesetIcon ruleset={beatmap.mode}/>
                                </span>
                            </BeatmapTab>
                        );
                    })}
                </div>

                {hasOverflow && (
                    <button
                        aria-label="Scroll difficulties right"
                        className="flex h-8 w-7 shrink-0 items-center justify-center pb-2 text-tertiary-600 transition-colors hover:text-primary-500 disabled:cursor-default disabled:opacity-30 dark:text-tertiary-400"
                        disabled={!canScrollRight}
                        onClick={() => scroll(1)}
                        type="button"
                    >
                        <MdChevronRight className="size-6"/>
                    </button>
                )}
            </div>
        </PageTabs>
    );
};

export default BeatmapsetDifficultyTabs;
