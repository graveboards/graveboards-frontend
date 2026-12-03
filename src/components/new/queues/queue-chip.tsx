import React, {FC} from 'react';
import {GoX} from "react-icons/go";
import {Queue} from "@/types/queue";

interface QueueChipProps {
    queue: Queue;
    removeQueue: (queue: Queue) => void;
}

const QueueChip: FC<QueueChipProps> = ({queue, removeQueue}) => {
    return (
        <div className="flex max-w-full rounded-full overflow-hidden text-sm tracking-wide">
            <div className="flex min-w-0 items-center gap-1 py-0.5 pl-1.5 pr-1.5 bg-tertiary-50 dark:bg-tertiary-800 text-black dark:text-white">
                <div
                   className="size-4 shrink-0 bg-gray-500 rounded-full bg-cover"
                   style={{backgroundImage: `url(${queue.user_profile?.avatar_url})`}}></div>
                <span className="truncate">{queue.name}</span>
            </div>
            <button type="button" aria-label={`Remove ${queue.name}`}
                onClick={() => removeQueue(queue)}
                className="flex shrink-0 items-center py-0.5 pr-1.5 bg-tertiary-50 dark:bg-tertiary-800 text-black dark:text-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-400">
                <GoX aria-hidden="true"/>
            </button>
        </div>
    );
};

export default QueueChip;
