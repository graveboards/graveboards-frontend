"use client";

import React, {
    type AnchorHTMLAttributes,
    type CSSProperties,
    type FC,
    type ImgHTMLAttributes,
    type ReactNode,
    useEffect,
    useId,
    useMemo,
    useRef,
    useState,
} from "react";
import Link from "next/link";
import {MdChevronRight, MdExpandMore} from "react-icons/md";
import {Button} from "@/components/ui/button";
import parse, {
    attributesToProps,
    domToReact,
    Element,
    type DOMNode,
    type HTMLReactParserOptions,
} from "html-react-parser";
import {cn} from "@/lib/utils";
import "./beatmapset-description.css";

interface BeatmapsetDescriptionProps {
    className?: string;
    html?: string | null;
    expandable?: boolean;
}

interface DescriptionSpoilerProps {
    children: ReactNode;
    title: ReactNode;
}

interface ParsedDescriptionLink {
    href: string;
    kind: "external" | "fragment" | "local-beatmap" | "local-beatmapset" | "osu";
}

const DISALLOWED_TAGS = new Set(["script", "style", "iframe", "object", "embed", "form", "input", "textarea", "select", "meta", "link"]);

const OSU_ORIGIN = "https://osu.ppy.sh";
const OSU_HOSTS = new Set(["osu.ppy.sh", "www.osu.ppy.sh"]);
const OSU_RULESETS = "(?:osu|taiko|fruits|mania)";

const classNamesWithoutJsHooks = (className?: string) => className
    ?.split(/\s+/)
    .filter((name) => name && !name.startsWith("js-"))
    .join(" ");

const hasClass = (element: Element, className: string) => (
    element.attribs.class?.split(/\s+/).includes(className) ?? false
);

const childElementWithClass = (element: Element, className: string) => (
    element.children.find((child) => child instanceof Element && hasClass(child, className)) as Element | undefined
);

const positiveInteger = (value?: string) => {
    const parsed = Number(value);

    return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
};

const inlineStyle = (style?: string) => style
    ? (attributesToProps({style}).style as CSSProperties | undefined)
    : undefined;

const parseDescriptionLink = (href: string): ParsedDescriptionLink | null => {
    if (href.startsWith("#")) {
        return {href, kind: "fragment"};
    }

    if (href.startsWith("mailto:")) {
        return {href, kind: "external"};
    }

    let url: URL;

    try {
        url = new URL(href, OSU_ORIGIN);
    } catch {
        return null;
    }

    if (url.protocol !== "http:" && url.protocol !== "https:") {
        return null;
    }

    if (!OSU_HOSTS.has(url.hostname.toLowerCase())) {
        return {href: url.href, kind: "external"};
    }

    const beatmapsetMatch = url.pathname.match(/^\/(?:beatmapsets|s)\/(\d+)\/?$/);

    if (beatmapsetMatch) {
        const beatmapMatch = url.hash.match(new RegExp(`^#${OSU_RULESETS}/(\\d+)$`));
        const beatmapsetId = beatmapsetMatch[1];

        return beatmapMatch
            ? {
                href: `/beatmapsets/${beatmapsetId}${url.hash}`,
                kind: "local-beatmap",
            }
            : {
                href: `/beatmapsets/${beatmapsetId}`,
                kind: "local-beatmapset",
            };
    }



    return {href: url.href, kind: "osu"};
};

const DescriptionSpoiler: FC<DescriptionSpoilerProps> = ({children, title}) => {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <div className="mt-2.5 first:mt-0">
            <button
                aria-expanded={isOpen}
                className="text-primary-600 dark:text-primary-300 inline-flex max-w-full cursor-pointer items-center gap-2 p-0 text-left font-bold hover:underline focus-visible:underline"
                onClick={() => setIsOpen((open) => !open)}
                type="button"
            >
                <MdChevronRight
                    aria-hidden="true"
                    className={cn("size-4 shrink-0 transition-transform duration-150", isOpen && "rotate-90")}
                />
                <span>{title}</span>
            </button>
            <div className="mt-2.5 pl-5" hidden={!isOpen}>
                {children}
            </div>
        </div>
    );
};

/**
 * On its own beatmapset's page, next/link changes only the hash, which fires no hashchange, so the page would keep
 * showing the previous difficulty. Links to other beatmapsets stay client-side.
 * The router's history.pushState keeps Back working (a bare location.hash entry is one the router ignores),
 * and the hashchange event tells the page which difficulty to show.
 */
const followSamePageDifficultyLink = (event: React.MouseEvent<HTMLAnchorElement>) => {
    const url = new URL(event.currentTarget.href);

    if (url.pathname !== window.location.pathname || event.button !== 0
        || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
    }

    event.preventDefault();

    if (url.hash !== window.location.hash) {
        window.history.pushState(null, "", url.hash);
        window.dispatchEvent(new HashChangeEvent("hashchange"));
    }
};

const DescriptionAnchor = ({element}: {element: Element}) => {
    const parsedLink = parseDescriptionLink(element.attribs.href ?? "");
    const children = domToReact(element.children as DOMNode[], parserOptions);
    const sourceProps = attributesToProps(element.attribs) as AnchorHTMLAttributes<HTMLAnchorElement>;
    const className = cn(
        "text-primary-600 dark:text-primary-300 no-underline hover:underline focus-visible:underline",
        classNamesWithoutJsHooks(element.attribs.class)
    );

    if (!parsedLink) {
        return <span className={className}>{children}</span>;
    }

    if (parsedLink.kind === "local-beatmap" || parsedLink.kind === "local-beatmapset") {
        return (
            <Link
                className={className}
                href={parsedLink.href}
                onClick={parsedLink.kind === "local-beatmap" ? followSamePageDifficultyLink : undefined}
                style={sourceProps.style}
                title={sourceProps.title}
            >
                {children}
            </Link>
        );
    }

    const opensNewTab = parsedLink.kind !== "fragment" && !parsedLink.href.startsWith("mailto:");

    return (
        <a
            className={className}
            href={parsedLink.href}
            rel={opensNewTab ? "nofollow noopener noreferrer" : sourceProps.rel}
            style={sourceProps.style}
            target={opensNewTab ? "_blank" : undefined}
            title={sourceProps.title}
        >
            {children}
        </a>
    );
};

const DescriptionImage = ({element}: {element: Element}) => {
    const src = element.attribs.src;

    if (!src || !/^https?:\/\//i.test(src)) {
        return null;
    }

    const props: ImgHTMLAttributes<HTMLImageElement> = {
        alt: element.attribs.alt ?? "",
        className: cn("inline-block h-auto max-w-full align-middle", classNamesWithoutJsHooks(element.attribs.class)),
        decoding: "async",
        height: positiveInteger(element.attribs.height ?? element.attribs["data-height"]),
        loading: "lazy",
        src,
        style: inlineStyle(element.attribs.style),
        title: element.attribs.title,
        width: positiveInteger(element.attribs.width ?? element.attribs["data-width"]),
    };

    const {alt, ...imageProps} = props;

    // eslint-disable-next-line @next/next/no-img-element
    return <img alt={alt ?? ""} {...imageProps}/>;
};

const parserOptions: HTMLReactParserOptions = {
    replace(domNode) {
        if (!(domNode instanceof Element)) {
            return;
        }

        if (DISALLOWED_TAGS.has(domNode.name.toLowerCase())) {
            return <></>;
        }

        if (domNode.name === "a") {
            return <DescriptionAnchor element={domNode}/>;
        }

        if (domNode.name === "img") {
            return <DescriptionImage element={domNode}/>;
        }

        if (hasClass(domNode, "bbcode-spoilerbox")) {
            const body = childElementWithClass(domNode, "bbcode-spoilerbox__body");
            const link = childElementWithClass(domNode, "bbcode-spoilerbox__link");
            const linkText = link && childElementWithClass(link, "bbcode-spoilerbox__link-text");

            if (body) {
                return (
                    <DescriptionSpoiler
                        title={linkText ? domToReact(linkText.children as DOMNode[], parserOptions) : "Spoiler"}
                    >
                        {domToReact(body.children as DOMNode[], parserOptions)}
                    </DescriptionSpoiler>
                );
            }
        }

        const className = domNode.attribs.class;
        const cleanClassName = classNamesWithoutJsHooks(className);

        if (className !== cleanClassName) {
            const props = attributesToProps(domNode.attribs);
            props.className = cleanClassName ?? "";

            return React.createElement(
                domNode.name,
                props,
                domToReact(domNode.children as DOMNode[], parserOptions)
            );
        }
    },
};

const COLLAPSED_DESCRIPTION_HEIGHT = 384;

const BeatmapsetDescription: FC<BeatmapsetDescriptionProps> = ({className, html, expandable = false}) => {
    const content = useMemo(() => (html ? parse(html, parserOptions) : null), [html]);
    const contentRef = useRef<HTMLDivElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const contentId = useId();
    const [isExpanded, setIsExpanded] = useState(false);
    const [contentHeight, setContentHeight] = useState(COLLAPSED_DESCRIPTION_HEIGHT);
    const [availableHeight, setAvailableHeight] = useState(Number.POSITIVE_INFINITY);
    const collapsedHeight = Math.min(COLLAPSED_DESCRIPTION_HEIGHT, availableHeight);
    const hasOverflow = contentHeight > collapsedHeight;

    useEffect(() => {
        setIsExpanded(false);
    }, [html]);

    useEffect(() => {
        const element = contentRef.current;
        if (!expandable || !element) return;

        const container = containerRef.current;
        const section = container?.closest("section");
        const measure = () => {
            setContentHeight(element.scrollHeight);
            if (!container || !section) return;

            // Reserve the section heading, toggle, gaps, sticky bars and page padding.
            const sectionHeight = section.getBoundingClientRect().height;
            const containerHeight = container.getBoundingClientRect().height;
            const topInset = Number.parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
            let bottomInset = 0;
            for (let ancestor = section.parentElement; ancestor; ancestor = ancestor.parentElement) {
                bottomInset = Number.parseFloat(getComputedStyle(ancestor).paddingBottom) || 0;
                if (bottomInset > 0) break;
            }
            const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
            setAvailableHeight(Math.max(1, Math.floor(viewportHeight - topInset - (sectionHeight - containerHeight) - bottomInset)));
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        if (section) observer.observe(section);
        window.addEventListener("resize", measure);
        window.visualViewport?.addEventListener("resize", measure);
        return () => {
            observer.disconnect();
            window.removeEventListener("resize", measure);
            window.visualViewport?.removeEventListener("resize", measure);
        };
    }, [expandable, html]);

    const description = (
        <div
            id={contentId}
            ref={containerRef}
            className={cn(
                "beatmapset-description relative overflow-hidden rounded-xl bg-tertiary-100 text-tertiary-900 wrap-anywhere dark:bg-tertiary-900 dark:text-tertiary-100",
                expandable && "transition-[max-height] duration-300 ease-in-out motion-reduce:transition-none",
                expandable && "overflow-y-auto overscroll-y-contain",
                !expandable && "min-h-101.5",
                !expandable && className,
            )}
            style={expandable ? {maxHeight: isExpanded ? Math.min(contentHeight, availableHeight) : collapsedHeight} : undefined}
        >
            <div
                ref={contentRef}
                className={expandable ? "flow-root p-4" : "absolute inset-0 overflow-x-hidden overflow-y-auto p-4"}
            >
                {content}
            </div>
        </div>
    );

    if (!expandable) return description;

    return (
        <div className={cn("min-w-0", className)}>
            {description}
            {hasOverflow && (
                <Button
                    aria-controls={contentId}
                    aria-expanded={isExpanded}
                    className="mx-auto mt-2 flex w-fit"
                    onClick={() => {
                        if (isExpanded && containerRef.current) containerRef.current.scrollTop = 0;
                        setIsExpanded((expanded) => !expanded);
                    }}
                    size="sm"
                    type="button"
                    variant="clear"
                >
                    {isExpanded ? "Show less" : "Show more"}
                    <MdExpandMore aria-hidden="true" className={cn("size-5 transition-transform", isExpanded && "rotate-180")}/>
                </Button>
            )}
        </div>
    );
};

export default BeatmapsetDescription;
