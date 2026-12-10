"use client";

import React, {useEffect} from "react";
import {MdClose, MdSearch} from "react-icons/md";
import {useDebouncedValue} from "@/hooks/use-debounced-value";
import {cn} from "@/lib/utils";

const SEARCH_DEBOUNCE_MS = 500;

/** The search box of a resource list: an icon that opens into a field. */
export const ResourceSearch = ({search, setSearch}: {
    search?: string,
    setSearch: React.Dispatch<React.SetStateAction<string>>
}) => {
    const [open, setOpen] = React.useState(Boolean(search));
    const [value, setValue] = React.useState(search ?? "");
    const debouncedValue = useDebouncedValue(value, SEARCH_DEBOUNCE_MS);

    const inputRef = React.useRef<HTMLInputElement>(null);
    const inputId = React.useId();

    useEffect(() => {
        setValue(search ?? "");
        if (search && search.length > 0) {
            setOpen(true);
        }
    }, [search]);

    useEffect(() => {
        setSearch(debouncedValue);
    }, [debouncedValue, setSearch]);

    // Focus waits for the field to leave aria-hidden, so it is announced; only the toggle opening it moves focus.
    const focusOnOpen = React.useRef(false);
    useEffect(() => {
        if (open && focusOnOpen.current) inputRef.current?.focus();
        focusOnOpen.current = false;
    }, [open]);

    const toggleOpen = () => {
        focusOnOpen.current = !open;
        setOpen(prev => !prev);
    }

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newValue = e.target.value;
        setValue(newValue);
    }

    const clearValue = () => {
        setValue('');
        setSearch('');
    }

    return (
        <div
            className={cn(
                open && 'bg-tertiary-100 dark:bg-tertiary-900',
                "flex items-center rounded-lg transition-all duration-300 ease-in-out relative"
            )}>
            <div
                className={cn("absolute inset-0 flex border-primary-500 border-2 rounded-lg duration-300 ease-in-out pointer-events-none z-1", value.length > 0 ? "opacity-100" : "opacity-0")}/>
            <button
                    type="button"
                    onClick={toggleOpen}
                    aria-label={open ? "Close resource search" : "Open resource search"}
                    aria-expanded={open}
                    aria-controls={inputId}
                    className={cn(
                        "p-1 size-9 rounded-lg hover:bg-tertiary-100 active:bg-tertiary-200 dark:hover:bg-tertiary-900 dark:active:bg-tertiary-800 flex items-center justify-center transition-all duration-300 ease-in-out box-border border-2 border-transparent",
                        value.length > 0 ? "text-primary-500" : "text-tertiary-600"
                    )}>
                <MdSearch className="size-5"/>
            </button>
            <input
                id={inputId}
                ref={inputRef}
                aria-label="Search resources"
                // Collapsed, the field has no width, so it leaves the tab order and the accessibility tree.
                tabIndex={open ? undefined : -1}
                aria-hidden={open ? undefined : true}
                className={cn(
                    "bg-transparent outline-hidden ring-none transition-all duration-300 ease-in-out",
                    open ? "opacity-100 @max-[25rem]/page:w-24 max-w-32 @min-[30rem]/page:max-w-40" : "opacity-0 max-w-0"
                )}
                type="text"
                value={value}
                onChange={handleChange}
            />
            <button
                type="button"
                onClick={clearValue}
                disabled={value.length === 0}
                aria-label="Clear resource search"
                tabIndex={open ? undefined : -1}
                aria-hidden={open ? undefined : true}
                className={cn(
                    "rounded-lg enabled:hover:bg-tertiary-100 enabled:active:bg-tertiary-200 dark:enabled:hover:bg-tertiary-900 dark:enabled:active:bg-tertiary-800 flex items-center justify-center transition-all duration-300 ease-in-out z-0",
                    open ? "p-1 size-9" : "p-0 w-0",
                    value.length > 0 ? "text-primary-500 opacity-100" : "opacity-0"
                )}
            >
                <MdClose className="size-5"/>
            </button>
        </div>
    );
};
