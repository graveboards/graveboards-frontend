"use client";

import React, {FC} from "react";
import {Queue} from "@/types/queue";
import {MdChevronRight, MdEdit} from "react-icons/md";
import {useAuth} from "@/context/auth-context";
import Link from "next/link";
import {Button} from "@/components/ui/button";
import QueueStatus from "@/components/new/queues/status/queue-status";
import {canManageQueue} from "@/lib/queue-permissions";
import {CompactQueueDescription} from "@/components/new/queues/description/queue-description-markdown";
import {getUserProfilePath} from "@/utils/beatmap-utils";
import {QueueRuleChips} from "@/components/new/rules/queue-rule-chips";

interface QueuePanelProps {
    queue: Queue;
}

const QueueCard: FC<QueuePanelProps> = ({queue}) => {
    const {user, isAdmin} = useAuth();
    const canManage = canManageQueue(queue, user, isAdmin);

    return (
        <article aria-label={queue.name} className="group/queue-card relative isolate flex rounded-xl has-[>a:focus-visible]:outline-2 has-[>a:focus-visible]:outline-offset-2 has-[>a:focus-visible]:outline-primary-500">
            <Link href={`/queues/${queue.id}`}
                  aria-label={`Open queue ${queue.name}`}
                  className="absolute inset-0 z-0 rounded-xl focus-visible:outline-none"/>
            <div
                className="pointer-events-none relative z-10 px-8 py-6 flex-col gap-8 lg:flex-row w-full flex justify-between items-center rounded-xl bg-tertiary-50 transition-colors duration-300 ease-in-out group-hover/queue-card:bg-tertiary-200 dark:text-white dark:bg-tertiary-900 dark:group-hover/queue-card:bg-tertiary-800 self-stretch">
                <div className="flex w-full min-w-0 flex-col items-stretch gap-4 sm:flex-row sm:items-center sm:gap-6">
                    <div className="hidden lg:block size-24 rounded-xl shrink-0 bg-cover bg-tertiary-800"
                         style={{backgroundImage: `url(${queue.user_profile?.avatar_url})`}}></div>
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5 text-left">
                        <div>
                            <div className="font-semibold line-clamp-1 text-ellipsis">{queue.name}</div>
                            <div className="text-sm text-tertiary-600 dark:text-tertiary-400 line-clamp-1 text-ellipsis">Owned by <Link
                                href={getUserProfilePath(queue.user_id)}
                                target="_blank" rel="noopener noreferrer"
                                className="pointer-events-auto font-semibold">{queue.user_profile?.username || queue.user_id}</Link>
                                {
                                    queue.manager_profiles?.length > 0 && (
                                        <>
                                            {" • Managed by "}
                                            {
                                                queue.manager_profiles?.map((manager, index) => (
                                                    <span key={index}>
                                                    <Link href={getUserProfilePath(manager.user_id)}
                                                       target="_blank" rel="noopener noreferrer"
                                                       className="pointer-events-auto font-semibold">{manager.username}</Link>
                                                        {index < queue.manager_profiles?.length - 1 && ", "}
                                                </span>
                                                ))
                                            }
                                        </>
                                    )
                                }
                            </div>
                        </div>
                        {queue.description?.trim() && (
                            <CompactQueueDescription description={queue.description}/>
                        )}
                        <QueueRuleChips queueId={queue.id}/>
                    </div>
                    <div className="flex w-full shrink-0 items-center justify-between gap-4 sm:w-auto sm:justify-self-end sm:gap-8">
                        <QueueStatus isOpen={queue.is_open}/>

                        {canManage && (
                            <Button asChild rounded="full" size="lg" className="pointer-events-auto">
                                <Link href={`/queues/${queue.id}/manage`} aria-label={`Manage queue ${queue.name}`}>
                                    <MdEdit className="size-6" aria-hidden="true"/>
                                    <span className="lg:block hidden">Manage Queue</span>
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>
            </div>
            <Link href={`/queues/${queue.id}`}
                  aria-label={`Open ${queue.name}`}
                  className={`relative z-0 flex items-center justify-center bg-tertiary-100 hover:bg-tertiary-200 active:bg-tertiary-300 group-hover/queue-card:bg-tertiary-200 group-hover/queue-card:w-20 dark:bg-tertiary-800 dark:hover:bg-tertiary-700 dark:active:bg-tertiary-600 dark:group-hover/queue-card:bg-tertiary-700 pl-8 -ml-8 w-14 rounded-r-2xl transition-all duration-150 ease-in-out focus-visible:outline-none`}>
                <MdChevronRight className="size-6 shrink-0 text-tertiary-600 dark:text-tertiary-400 justify-self-end"/>
            </Link>
        </article>
    );
};

export default QueueCard;
