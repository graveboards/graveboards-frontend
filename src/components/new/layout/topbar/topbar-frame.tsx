"use client";

import {type ComponentProps, useEffect, useRef} from "react";

const STICKY_CLEARANCE_GAP = 8;
const EXCLUDED_FOCUS_CONTAINERS = "[data-topbar-frame], [data-page-tabs], aside, dialog, [role='dialog'], [data-radix-popper-content-wrapper]";

export default function TopbarFrame(props: ComponentProps<"header">) {
    const ref = useRef<HTMLElement>(null);

    useEffect(() => {
        const element = ref.current;
        if (!element) return;

        const root = document.documentElement;
        const updateHeight = () => root.style.setProperty("--topbar-height", `${element.getBoundingClientRect().height}px`);
        const observer = new ResizeObserver(updateHeight);
        // Padding changes when secondary navigation appears, so observe the full box.
        observer.observe(element, {box: "border-box"});
        updateHeight();

        let lastInputWasKeyboard = false;
        const handleKeyDown = (event: KeyboardEvent) => {
            if (!event.metaKey && !event.ctrlKey && !event.altKey) {
                lastInputWasKeyboard = true;
            }
        };
        const handlePointerDown = () => {
            lastInputWasKeyboard = false;
        };
        const handleFocusIn = (event: FocusEvent) => {
            if (!lastInputWasKeyboard || !(event.target instanceof HTMLElement)) return;
            if (event.target.closest(EXCLUDED_FOCUS_CONTAINERS)) return;

            const topbarHeight = parseFloat(root.style.getPropertyValue("--topbar-height")) || element.getBoundingClientRect().height;
            const tabsHeight = parseFloat(root.style.getPropertyValue("--page-tabs-height")) || 0;
            const headerBottom = topbarHeight + tabsHeight;
            const rect = event.target.getBoundingClientRect();

            if (rect.top < headerBottom) {
                const behavior: ScrollBehavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
                window.scrollBy({top: rect.top - headerBottom - STICKY_CLEARANCE_GAP, behavior});
            }
        };

        document.addEventListener("keydown", handleKeyDown, true);
        document.addEventListener("pointerdown", handlePointerDown, true);
        document.addEventListener("focusin", handleFocusIn, true);

        return () => {
            observer.disconnect();
            document.removeEventListener("keydown", handleKeyDown, true);
            document.removeEventListener("pointerdown", handlePointerDown, true);
            document.removeEventListener("focusin", handleFocusIn, true);
            root.style.removeProperty("--topbar-height");
        };
    }, []);

    return <header ref={ref} data-topbar-frame {...props}/>;
}
