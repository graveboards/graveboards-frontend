"use client";

import {useCallback, useEffect, useRef, useState, type CSSProperties} from "react";

const FOG_SIZE = 32;
const FOG_TRANSITION = "200ms ease-out";
const FOG_PROPERTIES = ["--fog-start", "--fog-end"];

/** A gradient stop only animates once the browser knows it is a length, so say so, once. */
let registered = false;
const registerFogProperties = () => {
    if (registered || typeof CSS === "undefined" || !("registerProperty" in CSS)) return;
    registered = true;
    FOG_PROPERTIES.forEach((name) => {
        try {
            CSS.registerProperty({name, syntax: "<length>", inherits: false, initialValue: "0px"});
        } catch {}
    });
};

/**
 * Fades the edges of a scrolling element while there is more to scroll to in that direction.
 * Attach `ref` and `style` to the scroll container. `axis` is the direction it scrolls in.
 */
export const useScrollFog = (axis: "x" | "y" = "y") => {
    const ref = useRef<HTMLDivElement>(null);
    const [fog, setFog] = useState({start: false, end: false});

    const update = useCallback(() => {
        const element = ref.current;
        if (!element) return;

        const [position, size, visible] = axis === "x"
            ? [element.scrollLeft, element.scrollWidth, element.clientWidth]
            : [element.scrollTop, element.scrollHeight, element.clientHeight];
        const start = position > 1;
        const end = size - position - visible > 1;
        setFog((previous) => previous.start === start && previous.end === end ? previous : {start, end});
    }, [axis]);

    useEffect(() => {
        const element = ref.current;
        if (!element) return;

        registerFogProperties();
        update();
        element.addEventListener("scroll", update, {passive: true});
        // Cards loading or moving change the content's size without any scrolling.
        const observer = new ResizeObserver(update);
        observer.observe(element);
        if (element.firstElementChild) observer.observe(element.firstElementChild);

        return () => {
            element.removeEventListener("scroll", update);
            observer.disconnect();
        };
    }, [update]);

    const direction = axis === "x" ? "to right" : "to bottom";
    // The fade grows and shrinks, rather than switching on, when the scroll reaches or leaves an end.
    const mask = `linear-gradient(${direction}, transparent, #000 var(--fog-start), #000 calc(100% - var(--fog-end)), transparent)`;
    const style = {
        "--fog-start": fog.start ? `${FOG_SIZE}px` : "0px",
        "--fog-end": fog.end ? `${FOG_SIZE}px` : "0px",
        maskImage: mask,
        WebkitMaskImage: mask,
        transition: FOG_PROPERTIES.map((name) => `${name} ${FOG_TRANSITION}`).join(", "),
    } as CSSProperties;

    return {ref, style};
};
