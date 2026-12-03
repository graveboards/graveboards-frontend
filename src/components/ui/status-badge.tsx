import type {ReactNode} from "react";
import {cn} from "@/lib/utils";

export interface StatusBadgePresentation {
    label: string;
    icon: ReactNode;
    className: string;
}

export interface StatusBadgeOptions {
    size?: "xs" | "sm" | "md" | "lg";
    display?: "text" | "icon" | "icon-text";
    /** Show only the icon below this breakpoint, keeping the full accessible label. */
    collapseAt?: "sm" | "md" | "lg" | "xl";
    /** Measure the breakpoint against the viewport or the nearest query container. */
    collapseRelativeTo?: "viewport" | "container";
    className?: string;
}

export interface StatusBadgeProps extends StatusBadgeOptions {
    label: string;
    icon: ReactNode;
    children?: ReactNode;
}

const sizeStyles = {
    xs: "h-4 px-1.5 text-xs",
    sm: "h-5 px-2.5 text-xs",
    md: "h-6.5 px-2.5 text-sm",
    lg: "h-12 px-6 text-base",
};

const collapsedLabelStyles = {
    viewport: {
        sm: "sr-only sm:not-sr-only",
        md: "sr-only md:not-sr-only",
        lg: "sr-only lg:not-sr-only",
        xl: "sr-only xl:not-sr-only",
    },
    container: {
        sm: "sr-only @min-[40rem]:not-sr-only",
        md: "sr-only @min-[48rem]:not-sr-only",
        lg: "sr-only @min-[64rem]:not-sr-only",
        xl: "sr-only @min-[80rem]:not-sr-only",
    },
};

const collapsedIconStyles = {
    viewport: {
        sm: "sm:hidden",
        md: "md:hidden",
        lg: "lg:hidden",
        xl: "xl:hidden",
    },
    container: {
        sm: "@min-[40rem]:hidden",
        md: "@min-[48rem]:hidden",
        lg: "@min-[64rem]:hidden",
        xl: "@min-[80rem]:hidden",
    },
};

export function StatusBadge({
    label,
    icon,
    size = "sm",
    display = "text",
    collapseAt,
    collapseRelativeTo = "viewport",
    className,
    children,
}: StatusBadgeProps) {
    const showIcon = display !== "text" || Boolean(collapseAt);

    return (
        <span data-slot="status-badge" title={label} className={cn(
            "inline-flex shrink-0 items-center justify-center gap-1 rounded-full align-middle font-bold whitespace-nowrap uppercase",
            sizeStyles[size],
            className,
        )}>
            {showIcon && <span aria-hidden="true" className={cn(
                "inline-flex shrink-0 items-center justify-center [&>svg]:size-[1em]",
                display === "text" && collapseAt && collapsedIconStyles[collapseRelativeTo][collapseAt],
            )}>{icon}</span>}
            <span className={cn(
                display === "icon" ? "sr-only" : collapseAt && collapsedLabelStyles[collapseRelativeTo][collapseAt],
            )}>{label}</span>
            {children}
        </span>
    );
}
