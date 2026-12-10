"use client";

import {usePathname} from "next/navigation";
import {MdOpenInNew} from "react-icons/md";
import {PageTab, PageTabs} from "@/components/new/layout/page-tabs";

interface BeatmapsetNavigationProps {
    beatmapsetId: number;
}

const BeatmapsetNavigation = ({beatmapsetId}: BeatmapsetNavigationProps) => {
    const pathname = usePathname();
    const normalizedPathname = pathname.replace(/\/+$/, "");

    const generalHref = `/beatmapsets/${beatmapsetId}`;

    const items = [
        {
            href: generalHref,
            label: "General",
            isActive: normalizedPathname === generalHref
                || normalizedPathname.startsWith(`${generalHref}/beatmaps`),
            external: false,
        },
        {
            href: `https://osu.ppy.sh/beatmapsets/${beatmapsetId}/discussion`,
            label: "Discussion",
            isActive: false,
            external: true,
        },
    ];

    return (
        <PageTabs aria-label="Beatmapset sections">
            {items.map((item) => (
                <PageTab
                    href={item.href}
                    isActive={item.isActive}
                    key={item.href}
                    rel={item.external ? "noopener noreferrer" : undefined}
                    target={item.external ? "_blank" : undefined}
                >
                    {item.external ? (
                        <span className="flex items-center gap-1">
                            {item.label}
                            <MdOpenInNew aria-hidden="true" className="size-4 shrink-0"/>
                            <span className="sr-only">(opens in a new tab)</span>
                        </span>
                    ) : item.label}
                </PageTab>
            ))}
        </PageTabs>
    );
};

export default BeatmapsetNavigation;
