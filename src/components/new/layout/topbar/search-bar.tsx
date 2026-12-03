"use client";

import React, {FC, useCallback, useEffect, useRef, useState} from 'react';
import {Button} from "@/components/ui/button";
import {MdSearch} from "react-icons/md";
import {usePathname, useRouter, useSearchParams} from "next/navigation";
import {useSearch} from "@/context/search/search-context";

const SEARCH_DEBOUNCE_MS = 500;

const SearchBar: FC = () => {
    const {setSearch, registerCancelPendingSearch} = useSearch();

    const {replace} = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const q = searchParams.get("q") ?? "";
    const scope = searchParams.get("scope") || "beatmapsets";

    const [value, setValue] = useState(q);

    const inputRef = useRef<HTMLInputElement>(null);
    const debounceTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const pushedQueryRef = useRef(q);
    const lastPathnameRef = useRef(pathname);
    const isSelfSearchNavRef = useRef(false);
    const routeRef = useRef({pathname, q, scope});
    routeRef.current = {pathname, q, scope};

    const cancelPendingSearch = useCallback(() => {
        if (debounceTimeoutRef.current !== null) {
            clearTimeout(debounceTimeoutRef.current);
            debounceTimeoutRef.current = null;
        }
    }, []);

    useEffect(() => {
        registerCancelPendingSearch(cancelPendingSearch);
        return () => registerCancelPendingSearch(null);
    }, [cancelPendingSearch, registerCancelPendingSearch]);

    // Cancel any pending debounced search as soon as navigation starts so a slow route transition cannot be superseded.
    useEffect(() => {
        const handleDocumentClick = (event: MouseEvent) => {
            if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
                return;
            }
            const target = event.target;
            const anchor = target instanceof Element ? target.closest<HTMLAnchorElement>("a[href]") : null;
            if (!anchor || anchor.hasAttribute("download")) return;
            if (anchor.target && anchor.target !== "_self") return;

            const rawHref = anchor.getAttribute("href");
            if (!rawHref || rawHref.startsWith("#")) return;

            try {
                const url = new URL(anchor.href, window.location.href);
                if (url.origin === window.location.origin && url.pathname === window.location.pathname && url.search === window.location.search) {
                    return;
                }
            } catch {
                return;
            }

            cancelPendingSearch();
        };

        const handlePopState = () => {
            cancelPendingSearch();
        };

        document.addEventListener("click", handleDocumentClick, true);
        window.addEventListener("popstate", handlePopState);

        return () => {
            document.removeEventListener("click", handleDocumentClick, true);
            window.removeEventListener("popstate", handlePopState);
            cancelPendingSearch();
        };
    }, [cancelPendingSearch]);

    useEffect(() => {
        const pathnameChanged = pathname !== lastPathnameRef.current;
        lastPathnameRef.current = pathname;
        const isSelfNav = isSelfSearchNavRef.current;
        isSelfSearchNavRef.current = false;

        if (q !== pushedQueryRef.current || (pathnameChanged && !isSelfNav)) {
            cancelPendingSearch();
            pushedQueryRef.current = q;
            setValue((prev) => prev === q ? prev : q);
        }

        setSearch(q);
    }, [cancelPendingSearch, pathname, q, setSearch]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const nextValue = e.target.value;
        setValue(nextValue);
        cancelPendingSearch();

        debounceTimeoutRef.current = setTimeout(() => {
            debounceTimeoutRef.current = null;
            const {pathname: currentPathname, q: currentQ, scope: currentScope} = routeRef.current;

            setSearch(nextValue);

            if (nextValue === currentQ && nextValue === pushedQueryRef.current) {
                return;
            }

            if (currentPathname !== "/search" && nextValue.trim().length === 0) {
                return;
            }

            const params = new URLSearchParams();
            params.set("scope", currentScope);

            if (nextValue) {
                params.set("q", nextValue);
            }

            const nextUrl = `/search?${params.toString()}`;
            pushedQueryRef.current = nextValue;
            isSelfSearchNavRef.current = currentPathname !== "/search";

            replace(nextUrl);
        }, SEARCH_DEBOUNCE_MS);
    };

    return (
        <div className="relative flex h-12 min-w-0 flex-1 items-center rounded-full">
            <div className="absolute">
                <Button rounded="full" variant="clear" className="px-2.5 ml-1 text-xl">
                    <MdSearch/>
                </Button>
            </div>
            <input
                ref={inputRef}
                value={value}
                onChange={handleChange}
                className="h-full w-0 min-w-0 flex-1 rounded-full px-12 caret-primary-500 outline-tertiary-400 dark:outline-hidden border-2 border-tertiary-200 dark:border-0 bg-white dark:bg-tertiary-900 dark:focus:bg-tertiary-800 transition-colors"
                placeholder="Type to search..."
            />
            {/*<div className="absolute right-0">
                <Button rounded="full" variant="clear" className="px-2.5 mr-1 text-xl">
                    <MdFilterList/>
                </Button>
            </div>*/}
        </div>
    );
}

export default SearchBar;
