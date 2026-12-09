"use client";

import React, {forwardRef, useCallback, useId, useState} from "react";
import {createPortal} from "react-dom";
import Dialog from "@/components/shared/dialog";
import QueuesSelect from "@/components/new/queues/queues-select";
import {Button} from "@/components/ui/button";
import {Switch} from "@/components/ui/switch";
import toast from "react-hot-toast";
import {useAuth} from "@/context/auth-context";
import {FaCircleNotch} from "react-icons/fa6";
import {getRequestTask, postRequest, type RequestTask} from "@/actions/requests";
import {useRevalidateRequests} from "@/hooks/use-revalidate-requests";
import type {Queue} from "@/types/queue";

const REQUEST_TASK_POLL_INTERVAL_MS = 1_000;
const REQUEST_TASK_TIMEOUT_MS = 5 * 60_000;
const MAX_REQUEST_QUEUES = 3;

const isPending = (task: RequestTask | null) => !task?.completed_at && !task?.failed_at;

/** Follows one submission until every task has an outcome. Each submission owns its toast and state. */
const trackRequestTasks = async (taskIds: string[], onSettled: () => Promise<unknown>) => {
    const toastId = toast.loading(
        taskIds.length === 1 ? "Processing your request..." : `Processing ${taskIds.length} requests...`,
    );
    const deadline = Date.now() + REQUEST_TASK_TIMEOUT_MS;
    let tasks: Array<RequestTask | null> = taskIds.map(() => null);

    do {
        await new Promise(resolve => setTimeout(resolve, REQUEST_TASK_POLL_INTERVAL_MS));
        tasks = await Promise.all(taskIds.map(async (taskId, index) => {
            const known = tasks[index];
            if (known?.completed_at) return known;
            // A failed poll keeps what is already known and is retried until the deadline.
            return await getRequestTask(taskId).catch(() => null) ?? known;
        }));
    } while (tasks.some(isPending) && Date.now() < deadline);

    void onSettled();

    if (tasks.some(task => task?.failed_at && !task.completed_at)) {
        toast.error("One or more requests couldn't be processed.", {id: toastId});
    } else if (tasks.some(isPending)) {
        toast.error("Processing is taking longer than expected. Check My Requests shortly.", {id: toastId});
    } else {
        toast.success(
            taskIds.length === 1 ? "Your request is ready!" : `${taskIds.length} requests are ready!`,
            {id: toastId},
        );
    }
};

interface RequestDialogProps {
    onClose: () => void;
}

const RequestDialog = forwardRef<HTMLDialogElement, RequestDialogProps>(
    ({ onClose }, ref) => {
        const [beatmapLink, setBeatmapLink] = useState<string>("");
        const [queues, setQueues] = useState<Queue[]>([]);
        const [comment, setComment] = useState<string>("");
        const [rulesAccepted, setRulesAccepted] = useState(false);
        const [isSubmitting, setIsSubmitting] = useState(false);
        const fieldId = useId();
        const revalidateRequests = useRevalidateRequests();
        const {user, isAuthenticated} = useAuth();

        const getBeatmapsetId = (link: string): number => {
            const match = link.match(/https:\/\/osu.ppy.sh\/beatmapsets\/(\d+)/);
            return match ? parseInt(match[1], 10) : -1;
        };

        const handleQueuesChange = useCallback((queues: Queue[]) => {
            if (queues.length <= MAX_REQUEST_QUEUES) {
                setQueues(queues);
                setRulesAccepted(false);
            }
        }, []);

        const handleSubmit = async (e: React.FormEvent) => {
            e.preventDefault();

            if (!isAuthenticated || !user || isSubmitting) return;

            const beatmapsetId = getBeatmapsetId(beatmapLink);

            if (beatmapsetId === -1) {
                toast.error("Invalid beatmap link.");
                return;
            }

            setIsSubmitting(true);

            const taskIds: string[] = [];
            const failedQueues: string[] = [];

            for (const queue of queues) {
                const result = await postRequest({
                    beatmapset_id: beatmapsetId,
                    queue_id: queue.id,
                    comment,
                    user_id: user.id!,
                    mv_checked: true,
                }).catch(() => null);

                if (result) {
                    taskIds.push(result.task_id);
                } else {
                    failedQueues.push(queue.name);
                }
            }

            setIsSubmitting(false);

            if (failedQueues.length > 0) {
                toast.error(`Failed to submit your request to: ${failedQueues.join(", ")}.`);
            }

            if (taskIds.length === 0) return;

            // The queue selection stays: `QueuesSelect` owns it and keeps showing it.
            setBeatmapLink("");
            setComment("");
            setRulesAccepted(false);
            onClose();

            void trackRequestTasks(taskIds, revalidateRequests);
        };

        if (typeof document === "undefined" || !isAuthenticated) return null;

        return (
            createPortal(
                <Dialog title={"Request a Map"} ref={ref} onClose={onClose}>
                    <form className="flex flex-col gap-3 mt-2" onSubmit={handleSubmit}>
                        <div className="flex flex-col gap-1">
                            <label htmlFor={`${fieldId}-link`} className="font-semibold dark:text-white">
                                Beatmapset Link<span className="text-red-500" aria-hidden="true">*</span>
                            </label>
                            <input
                                id={`${fieldId}-link`}
                                required
                                className=
                                    "w-full sm:w-auto placeholder-tertiary-500 dark:placeholder-tertiary-400 whitespace-nowrap p-2 rounded-lg dark:bg-tertiary-900 outline-hidden border flex items-center justify-between gap-1 transition-colors duration-300 ease-in-out focus:border-primary-500 focus:bg-tertiary-100 dark:focus:bg-tertiary-800 border-tertiary-300 dark:border-tertiary-700"
                                type="url"
                                placeholder="Beatmapset Link"
                                value={beatmapLink}
                                onChange={(e) => setBeatmapLink(e.target.value)}
                            />
                        </div>
                        <div className="flex flex-col gap-1">
                            <span id={`${fieldId}-queues`} className="font-semibold dark:text-white">
                                Queue(s)<span className="text-red-500" aria-hidden="true">*</span>
                                <span className="sr-only"> (required)</span>
                            </span>

                            <QueuesSelect maxSelections={MAX_REQUEST_QUEUES} onSelect={handleQueuesChange}
                                labelledBy={`${fieldId}-queues`} describedBy={`${fieldId}-queues-help`}/>

                            <span id={`${fieldId}-queues-help`} className="px-2 text-sm text-tertiary-600 dark:text-tertiary-400">
                                You can select up to {MAX_REQUEST_QUEUES} queues at once.
                            </span>
                        </div>

                        <div className="flex flex-col gap-1">
                        <label htmlFor={`${fieldId}-comment`} className="font-semibold dark:text-white">
                            Comment
                        </label>
                            <textarea
                                id={`${fieldId}-comment`}
                                className=
                                    "w-full sm:w-auto placeholder-tertiary-500 dark:placeholder-tertiary-400 whitespace-nowrap p-2 rounded-lg dark:bg-tertiary-900 outline-hidden border flex items-center justify-between gap-1 transition-colors duration-300 ease-in-out focus:border-primary-500 focus:bg-tertiary-100 dark:focus:bg-tertiary-800 border-tertiary-300 dark:border-tertiary-700"
                                placeholder="Comment"
                                value={comment}
                                onChange={(e) => setComment(e.target.value)}
                            />
                        </div>
                        <div className="flex items-center gap-2 text-sm text-tertiary-600 dark:text-tertiary-400">
                            <Switch
                                id="queue-rules-accepted"
                                required
                                checked={rulesAccepted}
                                onCheckedChange={setRulesAccepted}
                            />
                            <label htmlFor="queue-rules-accepted" className="cursor-pointer">
                                I have read and agree to the rules of the selected queue(s).
                                <span className="text-red-500">*</span>
                            </label>
                        </div>
                        <footer className="flex justify-end gap-2 mt-2">
                            <Button
                                rounded="lg"
                                className="px-4 py-2"
                                type="submit"
                                disabled={!beatmapLink || !queues.length || !rulesAccepted || isSubmitting}
                            >
                                {isSubmitting ? (
                                    <>
                                        Submitting

                                        <span className="items-center justify-center flex ml-1.5">
                                            <FaCircleNotch className="size-4 animate-spin" aria-hidden="true"/>
                                        </span>
                                    </>

                                ) : (
                                    <>
                                        Request
                                    </>
                                )}
                            </Button>
                        </footer>
                    </form>
                </Dialog>,
                document.body
            )
        );
    }
);

RequestDialog.displayName = "RequestDialog";

export default RequestDialog;
