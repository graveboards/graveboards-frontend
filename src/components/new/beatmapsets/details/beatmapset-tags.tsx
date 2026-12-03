"use client";

import {useEffect, useMemo, useRef, useState} from "react";
import Link from "next/link";
import {MdKeyboardArrowUp, MdMoreHoriz} from "react-icons/md";

interface BeatmapsetTagsProps {
    tags: string | string[];
}

const BeatmapsetTags = ({tags: tagsValue}: BeatmapsetTagsProps) => {
    const [open, setOpen] = useState(false);
    const tags = useMemo(() => (
        (Array.isArray(tagsValue) ? tagsValue : tagsValue.split(/\s+/))
            .map((tag) => tag.trim())
            .filter(Boolean)
    ), [tagsValue]);
    const [visibleTagCount, setVisibleTagCount] = useState(tags.length);
    const measurementRef = useRef<HTMLSpanElement>(null);
    const tagMeasurementRefs = useRef<Array<HTMLSpanElement | null>>([]);
    const buttonMeasurementRef = useRef<HTMLSpanElement>(null);

    useEffect(() => {
        const measurement = measurementRef.current;
        const buttonMeasurement = buttonMeasurementRef.current;
        if (!measurement || !buttonMeasurement) return;

        const updateVisibleTagCount = () => {
            const measuredTags = tagMeasurementRefs.current.slice(0, tags.length);
            const lineTops: number[] = [];
            const lineIndexes = measuredTags.map((tag) => {
                if (!tag) return -1;

                let lineIndex = lineTops.findIndex((top) => Math.abs(top - tag.offsetTop) < 1);
                if (lineIndex === -1) {
                    lineTops.push(tag.offsetTop);
                    lineIndex = lineTops.length - 1;
                }

                return lineIndex;
            });

            if (lineTops.length <= 2) {
                setVisibleTagCount(tags.length);
                return;
            }

            const availableWidth = measurement.clientWidth;
            const buttonWidth = buttonMeasurement.offsetWidth;
            let nextVisibleTagCount = 0;

            measuredTags.forEach((tag, index) => {
                const lineIndex = lineIndexes[index];
                if (!tag || lineIndex < 0 || lineIndex > 1) return;

                const buttonFitsOnLine = tag.offsetLeft + tag.offsetWidth + buttonWidth
                    <= availableWidth;
                if (lineIndex === 0 || buttonFitsOnLine) {
                    nextVisibleTagCount = index + 1;
                }
            });

            setVisibleTagCount(nextVisibleTagCount);
        };
        const resizeObserver = new ResizeObserver(updateVisibleTagCount);

        updateVisibleTagCount();
        resizeObserver.observe(measurement);

        return () => resizeObserver.disconnect();
    }, [tags]);

    const hasHiddenTags = visibleTagCount < tags.length;
    const renderedTags = open ? tags : tags.slice(0, visibleTagCount);

    return (
        <span className="relative block">
            <span
                ref={measurementRef}
                aria-hidden
                className="invisible pointer-events-none absolute inset-x-0 top-0 block"
            >
                {tags.map((tag, index) => (
                    <span
                        key={`${tag}-${index}`}
                        ref={(element) => { tagMeasurementRefs.current[index] = element; }}
                        className="inline-block whitespace-nowrap"
                    >
                        {tag}
                        &#8197;
                    </span>
                ))}
                <span ref={buttonMeasurementRef} className="inline-block size-6"/>
            </span>

            <span>
                {renderedTags.map((tag, index) => (
                    <span key={`${tag}-${index}`} className="inline-block whitespace-nowrap">
                        <Link href={`/search?q=${encodeURIComponent(tag)}`} className="hover:underline text-primary-500">
                            {tag}
                        </Link>
                        &#8197;
                    </span>
                ))}

                {hasHiddenTags && (
                    <button
                        type="button"
                        aria-expanded={open}
                        aria-label={open ? "Collapse tags" : "Show all tags"}
                        onClick={() => setOpen((currentOpen) => !currentOpen)}
                        className="rounded-full size-6 align-middle text-xs dark:bg-primary-900 bg-primary-100 text-primary-500 inline-flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                    >
                        {open ? <MdKeyboardArrowUp/> : <MdMoreHoriz/>}
                    </button>
                )}
            </span>

            {tags.length === 0 ? "-" : null}
        </span>
    );
};

export default BeatmapsetTags;
