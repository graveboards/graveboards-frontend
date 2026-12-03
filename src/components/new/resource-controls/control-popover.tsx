"use client";

import {useId, useSyncExternalStore, type ReactElement, type ReactNode} from "react";
import {Dialog, Popover} from "radix-ui";
import {MdClose} from "react-icons/md";
import {Button} from "@/components/ui/button";
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select";
import {cn} from "@/lib/utils";

export function ControlSelect({label, value, onChange, options, disabled, className, invalid, describedBy, onBlur}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    options: readonly {value: string; label: ReactNode; textValue?: string; disabled?: boolean}[];
    disabled?: boolean;
    className?: string;
    invalid?: boolean;
    describedBy?: string;
    onBlur?: () => void;
}) {
    return (
        <Select value={value} onValueChange={onChange} disabled={disabled}>
            <SelectTrigger aria-label={label} aria-invalid={invalid || undefined} aria-describedby={describedBy} onBlur={onBlur}
                className={cn("w-full min-w-0 [&>span]:truncate", invalid && "border-primary-500 dark:border-primary-500", className)}>
                <SelectValue placeholder="Choose…"/>
            </SelectTrigger>
            <SelectContent>
                {options.map(option => (
                    <SelectItem key={option.value} value={option.value} textValue={option.textValue} disabled={option.disabled}>
                        {option.label}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}

const mobileQuery = "(max-width: 639px)";
const subscribeToViewport = (onChange: () => void) => {
    const query = window.matchMedia(mobileQuery);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
};
const isMobileViewport = () => window.matchMedia(mobileQuery).matches;
const serverViewport = () => false;

export function ControlPopover({title, titleActions, description, icon, count, active = count > 0, open, onOpenChange, children, contentClassName, popoverClassName, trigger: customTrigger, footer, dirty = false}: {
    title: string;
    titleActions?: ReactNode;
    description: string;
    icon: ReactNode;
    count: number;
    active?: boolean;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    children: ReactNode;
    contentClassName?: string;
    popoverClassName?: string;
    trigger?: ReactElement;
    footer?: ReactNode;
    dirty?: boolean;
}) {
    const titleId = useId();
    const descriptionId = useId();
    const mobile = useSyncExternalStore(subscribeToViewport, isMobileViewport, serverViewport);
    const borderClass = dirty ? "border-primary-500" : "border-tertiary-300 dark:border-tertiary-700";
    const ringClass = dirty ? "ring-2 ring-primary-500" : "ring-1 ring-tertiary-300 dark:ring-tertiary-700";
    const trigger = customTrigger ?? (
        <button
            type="button"
            aria-label={`${title}${count ? ` (${count} applied)` : ""}${dirty ? ", unapplied changes" : ""}`}
            className={cn(
                "relative flex size-9 items-center justify-center rounded-lg border-2 transition-colors hover:bg-tertiary-100 active:bg-tertiary-200 focus-visible:outline-2 focus-visible:outline-primary-400 dark:hover:bg-tertiary-900 dark:active:bg-tertiary-800",
                active ? "border-primary-500 text-primary-500" : "border-transparent text-tertiary-600",
                open && "bg-tertiary-100 dark:bg-tertiary-900",
                dirty && !open && "motion-safe:animate-wiggle",
            )}
        >
            {icon}
        </button>
    );
    const content = (
        <>
            <header className={cn("flex shrink-0 items-start justify-between gap-3 border-b p-4", borderClass)}>
                <div className="min-w-0">
                    <div className="flex items-center gap-3">
                        {mobile ? (
                            <Dialog.Title className="flex shrink-0 items-center gap-2 font-semibold">{icon}{title}</Dialog.Title>
                        ) : (
                            <h3 id={titleId} className="flex shrink-0 items-center gap-2 font-semibold">{icon}{title}</h3>
                        )}
                        {titleActions}
                    </div>
                    {mobile ? (
                        <Dialog.Description className="mt-1 text-sm text-tertiary-600 dark:text-tertiary-400">{description}</Dialog.Description>
                    ) : (
                        <p id={descriptionId} className="mt-1 text-sm text-tertiary-600 dark:text-tertiary-400">{description}</p>
                    )}
                </div>
                <Button type="button" variant="clear" size="sm" aria-label={`Close ${title.toLowerCase()}`} onClick={() => onOpenChange(false)}>
                    <MdClose className="size-5"/>
                </Button>
            </header>
            <div className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain p-4", contentClassName)}>{children}</div>
            {footer && (
                <footer className={cn("flex shrink-0 flex-wrap items-center justify-between gap-2 border-t p-3", borderClass)}>
                    {footer}
                </footer>
            )}
        </>
    );

    if (mobile) {
        return (
            <Dialog.Root open={open} onOpenChange={onOpenChange}>
                <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
                <Dialog.Portal>
                    <Dialog.Overlay className="fixed inset-0 z-60 bg-tertiary-50 dark:bg-tertiary-900"/>
                    <Dialog.Content
                        className={cn(
                            "fixed inset-0 z-60 flex h-dvh w-screen flex-col overflow-hidden bg-tertiary-50 text-tertiary-950 dark:bg-tertiary-900 dark:text-white",
                            "ring-inset",
                            ringClass,
                        )}
                    >
                        {content}
                    </Dialog.Content>
                </Dialog.Portal>
            </Dialog.Root>
        );
    }

    return (
        <Popover.Root open={open} onOpenChange={onOpenChange} modal>
            <Popover.Trigger asChild>{trigger}</Popover.Trigger>
            <Popover.Portal>
                <Popover.Content
                    align="end"
                    sideOffset={12}
                    collisionPadding={12}
                    aria-labelledby={titleId}
                    aria-describedby={descriptionId}
                    className={cn(
                        "z-60 flex max-h-[min(80dvh,var(--radix-popover-content-available-height))] w-[min(42rem,calc(100vw-1.5rem))] max-w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-xl bg-tertiary-50 text-tertiary-950 shadow-xl dark:bg-tertiary-900 dark:text-white",
                        ringClass,
                        popoverClassName,
                    )}
                >
                    {content}
                </Popover.Content>
            </Popover.Portal>
        </Popover.Root>
    );
}
