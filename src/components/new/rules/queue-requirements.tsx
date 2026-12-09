"use client";

import {type FC, useId, useState} from "react";
import {MdExpandMore} from "react-icons/md";
import {cn} from "@/lib/utils";
import {useQueueRules, visibleRules} from "@/hooks/use-queue-rules";
import {RuleList} from "@/components/new/rules/rule-list";

/** The queue's rules as a list on its page. Open on wide screens, folded on phones. */
export const QueueRequirements: FC<{queueId: number}> = ({queueId}) => {
    const {rules} = useQueueRules(queueId);
    const contentId = useId();
    // Undefined until the visitor chooses: the screen width then decides.
    const [open, setOpen] = useState<boolean>();
    const shown = visibleRules(rules);

    if (!shown.length) return null;

    const toggle = () => setOpen(current => !(current ?? window.matchMedia("(min-width: 640px)").matches));

    return (
        <section className="mt-1.5 w-full max-w-2xl rounded-xl bg-tertiary-50 dark:bg-tertiary-900">
            <button type="button" aria-expanded={open} aria-controls={contentId} onClick={toggle}
                className="flex w-full items-center justify-between gap-4 rounded-xl px-4 py-2.5 text-left text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
                <span>Requirements <span className="font-normal text-tertiary-600 dark:text-tertiary-400">({shown.length})</span></span>
                <MdExpandMore aria-hidden="true" className={cn(
                    "size-5 shrink-0 text-tertiary-600 transition-transform dark:text-tertiary-400",
                    open === undefined ? "sm:rotate-180" : open && "rotate-180",
                )}/>
            </button>
            <div id={contentId} className={cn("px-4 pb-3", open === undefined ? "hidden sm:block" : !open && "hidden")}>
                <RuleList rules={shown}/>
            </div>
        </section>
    );
};
