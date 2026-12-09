"use client";

import Link from "next/link";
import React, { FC } from "react";
import { Queue } from "@/types/queue";
import QueueStatus from "@/components/new/queues/status/queue-status";
import ManageQueueButton from "@/components/new/queues/manage/manage-queue-button";
import QueueVisibility from "@/components/new/queues/visibility/queue-visibility";
import QueueAbout from "@/components/new/queues/description/queue-about";
import {getUserProfilePath} from "@/utils/beatmap-utils";
import {QueueRequirements} from "@/components/new/rules/queue-requirements";
import {QueueRuleChips} from "@/components/new/rules/queue-rule-chips";

interface QueueHeaderProps {
    queue: Queue;
}

const QueueHeader: FC<QueueHeaderProps> = ({ queue }) => {

    return (
        <div
            className="px-4 pt-6 sm:px-8 flex-col gap-8 lg:flex-row flex justify-between items-center rounded-xl dark:text-white self-stretch transition-colors duration-300 ease-in-out">
            <div className="flex w-full flex-1 flex-col items-center gap-6 lg:flex-row lg:items-start">
                <div className="flex w-full flex-1 flex-col items-center gap-6 sm:flex-row sm:items-start">
                    <div className="size-24 rounded-xl shrink-0 bg-cover"
                         style={{ backgroundImage: `url(${queue.user_profile.avatar_url})` }}></div>
                    <div className="flex w-full min-w-0 flex-1 flex-col gap-1.5">
                        <div>
                            <div className="font-semibold">{queue.name}</div>
                            <div className="text-sm text-tertiary-600 dark:text-tertiary-400">Owned by <Link
                                href={getUserProfilePath(queue.user_id)}
                                target="_blank" rel="noopener noreferrer"
                                className="font-semibold">{queue.user_profile.username}</Link>
                                {
                                    queue.manager_profiles.length > 0 && (
                                        <>
                                            {" • Managed by "}
                                            {
                                                queue.manager_profiles.map((manager, index) => (
                                                    <span key={index}>
                                                    <Link href={getUserProfilePath(manager.user_id)}
                                                       target="_blank" rel="noopener noreferrer"
                                                       className="font-semibold">{manager.username}</Link>
                                                        {index < queue.manager_profiles.length - 1 && ", "}
                                                </span>
                                                ))
                                            }
                                        </>
                                    )
                                }
                            </div>
                        </div>
                        <QueueAbout description={queue.description}/>
                        <QueueRuleChips queueId={queue.id} max={6}/>
                        <QueueRequirements queueId={queue.id}/>
                    </div>
                </div>

                <div className="flex h-fit shrink-0 items-center justify-self-end gap-4 lg:h-24">
                    <div className="flex flex-col items-center gap-1">
                        <QueueStatus isOpen={queue.is_open} />
                        <QueueVisibility visibility={queue.visibility}/>
                    </div>
                    <ManageQueueButton queue={queue} />
                </div>
            </div>
        </div>
    );
};

export default QueueHeader;
