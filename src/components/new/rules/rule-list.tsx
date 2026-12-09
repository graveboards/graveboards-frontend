import type {FC} from "react";
import {cn} from "@/lib/utils";
import {describeRule} from "@/lib/queue-rules";
import type {QueueRule} from "@/types/rule";

interface RuleListProps {
    rules: QueueRule[];
    /** Marks private and switched-off rules, for staff who are sent them. */
    showState?: boolean;
    className?: string;
}

/** A queue's rules as one plain sentence each. */
export const RuleList: FC<RuleListProps> = ({rules, showState = false, className}) => (
    <ul className={cn("flex flex-col gap-1.5 text-sm", className)}>
        {rules.map(rule => {
            const {icon: Icon, sentence} = describeRule(rule);

            return (
                <li key={rule.id} className={cn("flex items-start gap-2", showState && !rule.is_active && "opacity-50")}>
                    <Icon className="mt-0.5 size-4 shrink-0 text-tertiary-600 dark:text-tertiary-400" aria-hidden="true"/>
                    <span className="min-w-0">
                        {sentence}
                        {showState && !rule.is_active && (
                            <>{" "}<span className="ml-1.5 text-xs text-tertiary-600 dark:text-tertiary-400">switched off</span></>
                        )}
                        {showState && rule.is_active && !rule.is_public && (
                            <>{" "}<span className="ml-1.5 text-xs text-tertiary-600 dark:text-tertiary-400">hidden from requesters</span></>
                        )}
                    </span>
                </li>
            );
        })}
    </ul>
);
