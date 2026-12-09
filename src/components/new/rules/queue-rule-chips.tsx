"use client";

import type {FC} from "react";
import {cn} from "@/lib/utils";
import {describeRule} from "@/lib/queue-rules";
import {useQueueRules, visibleRules} from "@/hooks/use-queue-rules";
import {Popover, PopoverContent, PopoverTrigger} from "@/components/ui/popover";
import {RuleList} from "@/components/new/rules/rule-list";

const chipClassName = cn(
    "pointer-events-auto inline-flex h-6 cursor-pointer items-center gap-1 rounded-full border border-tertiary-300 px-2 text-xs font-semibold",
    "text-tertiary-700 transition-colors hover:bg-tertiary-100 data-[state=open]:border-primary-500 dark:border-tertiary-700 dark:text-tertiary-300 dark:hover:bg-tertiary-800",
    "outline-none focus-visible:ring-2 focus-visible:ring-primary-500",
);

interface QueueRuleChipsProps {
    queueId: number;
    /** Rules past this many fold into a "+N" chip. */
    max?: number;
    className?: string;
}

/** The queue's main limits as chips. Each opens the full wording. */
export const QueueRuleChips: FC<QueueRuleChipsProps> = ({queueId, max = 4, className}) => {
    const {rules} = useQueueRules(queueId);
    const shown = visibleRules(rules);

    if (!shown.length) return null;

    const rest = shown.slice(max);

    return (
        <ul aria-label="Requirements" className={cn("flex flex-wrap gap-1.5", className)}>
            {shown.slice(0, max).map(rule => {
                const {icon: Icon, chip, sentence} = describeRule(rule);
                // The star rating icon already draws a star, so drop the leading star symbol from the chip text.
                const label = rule.type === "beatmap_star_rating" ? chip.replace(/^★\s*/, "") : chip;

                return (
                    <li key={rule.id} className="flex">
                        <Popover>
                            <PopoverTrigger className={chipClassName}>
                                <Icon className="size-3.5 shrink-0" aria-hidden="true"/>
                                {label}
                            </PopoverTrigger>
                            <PopoverContent align="start" className="w-64 p-3 text-sm">{sentence}</PopoverContent>
                        </Popover>
                    </li>
                );
            })}
            {rest.length > 0 && (
                <li className="flex">
                    <Popover>
                        <PopoverTrigger className={chipClassName} aria-label={`${rest.length} more requirements`}>+{rest.length}</PopoverTrigger>
                        <PopoverContent align="start" className="w-72 p-3"><RuleList rules={rest}/></PopoverContent>
                    </Popover>
                </li>
            )}
        </ul>
    );
};
