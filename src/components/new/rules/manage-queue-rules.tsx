"use client";

import {type FC, useId, useState} from "react";
import Link from "next/link";
import {MdEdit, MdExpandMore} from "react-icons/md";
import type {Queue} from "@/types/queue";
import {cn} from "@/lib/utils";
import {useAuth} from "@/context/auth-context";
import {canEditQueueSettings} from "@/lib/queue-permissions";
import {useQueueRules} from "@/hooks/use-queue-rules";
import {RuleList} from "@/components/new/rules/rule-list";

/** The rules in force, for the staff handling requests. Only the owner gets the link to change them. */
export const ManageQueueRules: FC<{queue: Queue}> = ({queue}) => {
    const {user, isAdmin} = useAuth();
    const {rules} = useQueueRules(queue.id);
    const contentId = useId();
    const [open, setOpen] = useState(false);

    if (!rules.length) return null;

    const active = rules.filter(rule => rule.is_active).length;

    return (
        <section className="rounded-xl bg-tertiary-50 dark:bg-tertiary-900">
            <div className="flex items-center gap-2 pr-3">
                <button type="button" aria-expanded={open} aria-controls={contentId} onClick={() => setOpen(current => !current)}
                    className="flex min-w-0 flex-1 items-center gap-2 rounded-xl px-4 py-3 text-left text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
                    <MdExpandMore aria-hidden="true"
                        className={cn("size-5 shrink-0 text-tertiary-600 transition-transform dark:text-tertiary-400", open && "rotate-180")}/>
                    <span>Rules in force <span className="font-normal text-tertiary-600 dark:text-tertiary-400">({active})</span></span>
                </button>
                {canEditQueueSettings(queue, user, isAdmin) && (
                    <Link href={`/queues/${queue.id}/settings#request-rules`}
                        className="flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-tertiary-600 transition-colors hover:bg-tertiary-100 hover:text-tertiary-800 dark:text-tertiary-400 dark:hover:bg-tertiary-800 dark:hover:text-tertiary-100">
                        <MdEdit className="size-4" aria-hidden="true"/>
                        Edit rules
                    </Link>
                )}
            </div>
            <div id={contentId} className={cn("px-4 pb-4 pl-11", !open && "hidden")}>
                <RuleList rules={rules} showState/>
            </div>
        </section>
    );
};
