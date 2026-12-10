"use client";

import React, {type FC, useCallback, useEffect, useMemo, useRef, useState} from "react";
import {usePathname} from "next/navigation";
import toast from "react-hot-toast";
import {FaCircleNotch} from "react-icons/fa6";
import {MdErrorOutline, MdRefresh} from "react-icons/md";
import {Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle} from "@/components/ui/dialog";
import QueuesSelect from "@/components/new/queues/queues-select";
import {Button} from "@/components/ui/button";
import {Switch} from "@/components/ui/switch";
import {useAuth} from "@/context/auth-context";
import {API_URL} from "@/lib/constants";
import {cleanBlockDetail} from "@/lib/queue-rules";
import {getRequestTask, postRequest, type RequestSubmission, type RequestTask} from "@/actions/requests";
import {useRevalidateRequests} from "@/hooks/use-revalidate-requests";
import {useQueuesRules, visibleRules} from "@/hooks/use-queue-rules";
import type {Queue} from "@/types/queue";
import type {BeatmapsetPreview, RequestCheckQueueResult, RequestCheckResponse} from "@/types/rule";
import RequestBeatmapsetCard, {type BeatmapPreviewStatus} from "@/components/new/beatmapsets/cards/request-beatmapset-card";
import {RequestQueueCard, RequestQueuePlaceholderCard} from "@/components/new/rules/request-queue-card";
import {RequestSubmissionResults, type SubmissionOutcome} from "@/components/new/rules/request-submission-results";

const REQUEST_TASK_POLL_INTERVAL_MS = 1_000;
const REQUEST_TASK_TIMEOUT_MS = 5 * 60_000;
const MAX_REQUEST_QUEUES = 3;
const BEATMAP_LOOKUP_DEBOUNCE_MS = 300;

const parseBeatmapsetId = (link: string): number => {
    const trimmed = link.trim();
    const match = trimmed.match(/^https?:\/\/osu\.ppy\.sh\/(?:beatmapsets|s)\/(\d+)(?:[/?#].*)?$/i);

    return match ? parseInt(match[1], 10) : -1;
};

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

interface PreflightState {
    beatmapsetId: number;
    beatmapset?: BeatmapsetPreview;
    beatmapsetEligible: boolean;
    beatmapsetReason?: string | null;
    queueResults: Record<number, RequestCheckQueueResult>;
    errorKind?: "not_found" | "error";
    errorMessage?: string | null;
}

const INITIAL_PREFLIGHT: PreflightState = {
    beatmapsetId: -1,
    beatmapsetEligible: true,
    queueResults: {},
};

const extractProblemDetail = async (response: Response): Promise<string | null> => {
    try {
        const payload = await response.json() as {detail?: unknown};
        return typeof payload.detail === "string" && payload.detail.trim() ? payload.detail.trim() : null;
    } catch {
        return null;
    }
};

interface RequestDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

const RequestDialog: FC<RequestDialogProps> = ({open, onOpenChange}) => {
    const [beatmapLink, setBeatmapLink] = useState("");
    const [queues, setQueues] = useState<Queue[]>([]);
    const [comment, setComment] = useState("");
    const [rulesAccepted, setRulesAccepted] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isFetchingPreflight, setIsFetchingPreflight] = useState(false);
    const [preflight, setPreflight] = useState<PreflightState>(INITIAL_PREFLIGHT);
    const [retryNonce, setRetryNonce] = useState(0);
    const revalidateRequests = useRevalidateRequests();
    const {user, isAuthenticated} = useAuth();

    const pathname = usePathname();
    const routeQueueId = pathname.match(/^\/queues\/(\d+)(?:\/|$)/)?.[1] ?? "1";
    const [initializedRouteQueueId, setInitializedRouteQueueId] = useState<string | null>(null);
    const beatmapsetId = parseBeatmapsetId(beatmapLink);
    const [debouncedId, setDebouncedId] = useState(beatmapsetId);
    const activeRequestRef = useRef(0);

    useEffect(() => {
        if (beatmapsetId <= 0) {
            setDebouncedId(beatmapsetId);
            return;
        }
        const timer = setTimeout(() => setDebouncedId(beatmapsetId), BEATMAP_LOOKUP_DEBOUNCE_MS);

        return () => clearTimeout(timer);
    }, [beatmapsetId]);

    const queueIds = useMemo(() => queues.map(queue => queue.id), [queues]);
    const queueIdsKey = queueIds.join(",");
    const {rules: rulesByQueue, errors: rulesErrorsByQueue, loaded: rulesLoadedByQueue} = useQueuesRules(queueIds);

    useEffect(() => {
        if (!open || debouncedId <= 0) {
            setIsFetchingPreflight(false);
            if (debouncedId <= 0) {
                setPreflight(INITIAL_PREFLIGHT);
            }
            return;
        }

        const requestToken = ++activeRequestRef.current;
        const controller = new AbortController();
        setIsFetchingPreflight(true);

        const runPreflight = async () => {
            try {
                if (queueIds.length > 0) {
                    const response = await fetch(`${API_URL}/requests/check`, {
                        method: "POST",
                        headers: {"Content-Type": "application/json"},
                        body: JSON.stringify({
                            beatmapset_id: debouncedId,
                            queue_ids: queueIds,
                        }),
                        signal: controller.signal,
                    });

                    if (activeRequestRef.current !== requestToken) return;

                    if (response.status === 404) {
                        const detail = await extractProblemDetail(response);
                        setPreflight({
                            beatmapsetId: debouncedId,
                            beatmapsetEligible: false,
                            queueResults: {},
                            errorKind: "not_found",
                            errorMessage: detail,
                        });
                        return;
                    }

                    if (!response.ok) {
                        const detail = await extractProblemDetail(response);
                        setPreflight(current => ({
                            beatmapsetId: debouncedId,
                            beatmapset: current.beatmapsetId === debouncedId ? current.beatmapset : undefined,
                            beatmapsetEligible: false,
                            queueResults: {},
                            errorKind: "error",
                            errorMessage: detail ?? (response.status === 429
                                ? "Too many lookups right now. Please wait a moment and retry."
                                : "Could not verify this beatmapset right now."),
                        }));
                        return;
                    }

                    const data = await response.json() as RequestCheckResponse;
                    if (activeRequestRef.current !== requestToken) return;

                    const queueResults: Record<number, RequestCheckQueueResult> = {};
                    for (const item of data.queues) {
                        queueResults[item.queue_id] = item;
                    }

                    setPreflight({
                        beatmapsetId: debouncedId,
                        beatmapset: data.beatmapset,
                        beatmapsetEligible: data.beatmapset_eligible,
                        beatmapsetReason: data.beatmapset_reason,
                        queueResults,
                    });
                    return;
                }

                const response = await fetch(`${API_URL}/beatmapsets/${debouncedId}/preview`, {
                    signal: controller.signal,
                });

                if (activeRequestRef.current !== requestToken) return;

                if (response.status === 404) {
                    const detail = await extractProblemDetail(response);
                    setPreflight({
                        beatmapsetId: debouncedId,
                        beatmapsetEligible: false,
                        queueResults: {},
                        errorKind: "not_found",
                        errorMessage: detail,
                    });
                    return;
                }

                if (!response.ok) {
                    const detail = await extractProblemDetail(response);
                    setPreflight({
                        beatmapsetId: debouncedId,
                        beatmapsetEligible: false,
                        queueResults: {},
                        errorKind: "error",
                        errorMessage: detail ?? (response.status === 429
                            ? "Too many lookups right now. Please wait a moment and retry."
                            : "Could not load this beatmapset from osu! right now."),
                    });
                    return;
                }

                const preview = await response.json() as BeatmapsetPreview;
                if (activeRequestRef.current !== requestToken) return;

                setPreflight({
                    beatmapsetId: debouncedId,
                    beatmapset: preview,
                    beatmapsetEligible: true,
                    queueResults: {},
                });
            } catch (error) {
                if (controller.signal.aborted || activeRequestRef.current !== requestToken) return;
                setPreflight({
                    beatmapsetId: debouncedId,
                    beatmapsetEligible: false,
                    queueResults: {},
                    errorKind: "error",
                    errorMessage: error instanceof Error ? error.message : "Could not reach Graveboards right now.",
                });
            } finally {
                if (activeRequestRef.current === requestToken) {
                    setIsFetchingPreflight(false);
                }
            }
        };

        void runPreflight();

        return () => controller.abort();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, debouncedId, queueIdsKey, retryNonce]);

    const pendingDebounce = beatmapsetId > 0 && debouncedId !== beatmapsetId;
    const isSameBeatmapset = preflight.beatmapsetId === debouncedId && debouncedId > 0;
    const activeBeatmapset = isSameBeatmapset ? preflight.beatmapset : undefined;

    const beatmapStatus: BeatmapPreviewStatus = useMemo(() => {
        if (!beatmapLink.trim()) return "idle";
        if (beatmapsetId <= 0) return "invalid";
        if (pendingDebounce) return "loading";
        if (isSameBeatmapset && preflight.errorKind === "not_found") return "not_found";
        if (isSameBeatmapset && preflight.errorKind === "error" && !activeBeatmapset) return "error";
        if (activeBeatmapset) return "ready";
        if (isFetchingPreflight) return "loading";

        return "loading";
    }, [
        beatmapLink,
        beatmapsetId,
        pendingDebounce,
        isSameBeatmapset,
        preflight.errorKind,
        activeBeatmapset,
        isFetchingPreflight,
    ]);

    const isCheckingQueues = beatmapsetId > 0 && queues.length > 0 && (
        pendingDebounce
        || isFetchingPreflight
        || !isSameBeatmapset
    );

    const queueResults = isSameBeatmapset ? preflight.queueResults : {};
    const beatmapsetBlocked = isSameBeatmapset && !preflight.beatmapsetEligible && !preflight.errorKind;
    const blockedQueues = queues.filter(queue => {
        const result = queueResults[queue.id];
        return result !== undefined && !result.eligible;
    });
    const hasAllQueueVerdicts = queues.length > 0 && queues.every(queue => queueResults[queue.id] !== undefined);
    const hasPreflightError = isSameBeatmapset && Boolean(preflight.errorKind);
    const rulesBlocked = beatmapsetBlocked || blockedQueues.length > 0 || hasPreflightError;

    const canSubmit = (
        beatmapStatus === "ready"
        && !isCheckingQueues
        && queues.length > 0
        && hasAllQueueVerdicts
        && !rulesBlocked
        && rulesAccepted
        && !isSubmitting
    );

    const handleRetry = useCallback(() => {
        setRetryNonce(value => value + 1);
    }, []);

    const handleQueuesChange = useCallback((next: Queue[]) => {
        if (next.length <= MAX_REQUEST_QUEUES) {
            setQueues(next);
            setRulesAccepted(false);
            setInitializedRouteQueueId(routeQueueId);
        }
    }, [routeQueueId]);

    const handleRemoveQueue = useCallback((target: Queue) => {
        setQueues(current => current.filter(item => item.id !== target.id));
        setRulesAccepted(false);
        setInitializedRouteQueueId(routeQueueId);
    }, [routeQueueId]);

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();

        if (!isAuthenticated || !user || !canSubmit) return;

        setIsSubmitting(true);

        const taskIds: string[] = [];
        const outcomes: SubmissionOutcome[] = [];

        for (const queue of queues) {
            const result = await postRequest({
                beatmapset_id: beatmapsetId,
                queue_id: queue.id,
                comment,
                user_id: user.id!,
                mv_checked: true,
            }).catch((): RequestSubmission => ({ok: false}));

            if (result.ok) {
                taskIds.push(result.task_id);
            }

            outcomes.push({queueName: queue.name, ok: result.ok, reason: result.ok ? undefined : result.reason});
        }

        setIsSubmitting(false);

        const failedCount = outcomes.filter(outcome => !outcome.ok).length;

        if (failedCount > 0) {
            toast(<RequestSubmissionResults outcomes={outcomes}/>, {duration: 12_000});
        }

        if (taskIds.length === 0) {
            setRulesAccepted(false);
            setPreflight(current => ({...current, queueResults: {}}));
            setRetryNonce(value => value + 1);
            return;
        }

        setBeatmapLink("");
        setComment("");
        setRulesAccepted(false);
        setPreflight(INITIAL_PREFLIGHT);
        onOpenChange(false);

        void trackRequestTasks(taskIds, revalidateRequests);
    };

    if (!isAuthenticated) return null;

    const blockMessage = beatmapsetBlocked
        ? cleanBlockDetail(preflight.beatmapsetReason || "This beatmapset is already ranked and cannot be requested.")
        : blockedQueues.length > 0
            ? blockedQueues.length === 1
                ? `This map doesn't pass the rules for ${blockedQueues[0].name}.`
                : `${blockedQueues.length} selected queues can't accept this map. Remove them or choose another map.`
            : hasPreflightError && preflight.errorKind === "error"
                ? (preflight.errorMessage || "Could not verify queue rules right now. Retry before submitting.")
                : null;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                className="flex max-h-[90dvh] w-full max-w-[calc(100vw-1.5rem)] flex-col gap-0 overflow-hidden border-tertiary-300 bg-white p-0 text-black sm:max-w-2xl md:max-w-4xl lg:max-w-5xl dark:border-tertiary-700 dark:bg-tertiary-900 dark:text-white"
            >
                <DialogHeader className="shrink-0 border-b border-tertiary-200 px-6 py-4 text-left dark:border-tertiary-800">
                    <DialogTitle className="text-xl font-semibold">Request a Map</DialogTitle>
                    <DialogDescription className="text-sm text-tertiary-600 dark:text-tertiary-400">
                        Paste a beatmapset link and pick up to {MAX_REQUEST_QUEUES} queues. All selected queue rules must pass before you can submit.
                    </DialogDescription>
                </DialogHeader>

                <form className="flex min-h-0 flex-1 flex-col" onSubmit={handleSubmit}>
                    <div className="grid min-h-0 flex-1 grid-cols-1 gap-6 overflow-y-auto p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]">
                        {/* Left column: beatmap link, live beatmap preview card, comment */}
                        <div className="flex min-w-0 flex-col gap-4">
                            <div className="flex flex-col gap-1.5">
                                <label htmlFor="request-beatmap-link" className="text-sm font-semibold">
                                    Beatmapset Link<span className="text-red-500" aria-hidden="true">*</span>
                                </label>
                                <input
                                    id="request-beatmap-link"
                                    aria-required="true"
                                    className="w-full rounded-lg border border-tertiary-300 bg-white px-3 py-2 text-sm placeholder-tertiary-500 outline-hidden transition-colors focus:border-primary-500 focus:bg-tertiary-50 dark:border-tertiary-700 dark:bg-tertiary-950 dark:placeholder-tertiary-400 dark:focus:bg-tertiary-800"
                                    type="url"
                                    placeholder="https://osu.ppy.sh/beatmapsets/1281388"
                                    value={beatmapLink}
                                    onChange={event => setBeatmapLink(event.target.value)}
                                />
                            </div>

                            <RequestBeatmapsetCard
                                status={beatmapStatus}
                                beatmapsetId={beatmapsetId}
                                beatmapset={activeBeatmapset}
                                beatmapsetBlocked={beatmapsetBlocked}
                                errorMessage={isSameBeatmapset ? preflight.errorMessage : null}
                                onRetry={handleRetry}
                            />

                            <div className="flex flex-col gap-1.5">
                                <label htmlFor="request-comment" className="text-sm font-semibold">
                                    Comment
                                </label>
                                <textarea
                                    id="request-comment"
                                    rows={3}
                                    className="w-full resize-none rounded-lg border border-tertiary-300 bg-white px-3 py-2 text-sm placeholder-tertiary-500 outline-hidden transition-colors focus:border-primary-500 focus:bg-tertiary-50 dark:border-tertiary-700 dark:bg-tertiary-950 dark:placeholder-tertiary-400 dark:focus:bg-tertiary-800"
                                    placeholder="Optional note for the queue managers..."
                                    value={comment}
                                    onChange={event => setComment(event.target.value)}
                                />
                            </div>
                        </div>

                        {/* Right column: queue selector + compact queue cards with live rule verdicts */}
                        <div className="flex min-w-0 flex-col gap-4">
                            <div className="flex flex-col gap-1.5">
                                <span id="request-queues-label" className="text-sm font-semibold">
                                    Queue(s)<span className="text-red-500" aria-hidden="true">*</span>
                                    <span className="sr-only"> (required)</span>
                                </span>
                                <QueuesSelect
                                    maxSelections={MAX_REQUEST_QUEUES}
                                    value={queues}
                                    autoSelectRouteQueue={initializedRouteQueueId !== routeQueueId}
                                    onRouteQueueInitialized={setInitializedRouteQueueId}
                                    onSelect={handleQueuesChange}
                                    labelledBy="request-queues-label"
                                    describedBy="request-queues-help"
                                />
                                <span id="request-queues-help" className="text-xs text-tertiary-600 dark:text-tertiary-400">
                                    You can select up to {MAX_REQUEST_QUEUES} queues at once.
                                </span>
                            </div>

                            <div className="flex flex-col gap-3">
                                {queues.length === 0 ? (
                                    <RequestQueuePlaceholderCard/>
                                ) : (
                                    queues.map(queue => (
                                        <RequestQueueCard
                                            key={queue.id}
                                            queue={queue}
                                            rules={visibleRules(rulesByQueue[queue.id] ?? [])}
                                            rulesLoading={!rulesLoadedByQueue[queue.id]}
                                            rulesError={Boolean(rulesErrorsByQueue[queue.id])}
                                            checkResult={queueResults[queue.id]}
                                            isChecking={isCheckingQueues}
                                            onRemove={handleRemoveQueue}
                                        />
                                    ))
                                )}
                            </div>
                        </div>
                    </div>

                    <footer className="flex shrink-0 flex-col gap-3 border-t border-tertiary-200 bg-tertiary-50/70 px-6 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-tertiary-800 dark:bg-tertiary-950/60">
                        <div className="flex min-w-0 flex-col gap-1.5">
                            {blockMessage && (
                                <div role="alert" className="flex flex-wrap items-center gap-2 text-xs font-semibold text-red-600 dark:text-red-400">
                                    <span className="flex items-center gap-1.5">
                                        <MdErrorOutline className="size-4 shrink-0" aria-hidden="true"/>
                                        <span>{blockMessage}</span>
                                    </span>
                                    {hasPreflightError && preflight.errorKind === "error" && (
                                        <button
                                            type="button"
                                            onClick={handleRetry}
                                            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-red-500/40 px-2 py-0.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-500/10 dark:text-red-300"
                                        >
                                            <MdRefresh className="size-3.5" aria-hidden="true"/>
                                            Retry
                                        </button>
                                    )}
                                </div>
                            )}
                            <div className="flex items-center gap-2.5 text-sm text-tertiary-700 dark:text-tertiary-300">
                                <Switch
                                    id="queue-rules-accepted"
                                    checked={rulesAccepted && !rulesBlocked}
                                    onCheckedChange={setRulesAccepted}
                                    disabled={rulesBlocked || !queues.length}
                                />
                                <label
                                    htmlFor="queue-rules-accepted"
                                    className={rulesBlocked || !queues.length ? "cursor-not-allowed opacity-60" : "cursor-pointer"}
                                >
                                    I have read and agree to the rules of the selected queue(s).
                                    <span className="text-red-500" aria-hidden="true">*</span>
                                </label>
                            </div>
                        </div>

                        <div className="flex shrink-0 items-center justify-end gap-2">
                            <Button
                                type="button"
                                variant="clear"
                                rounded="lg"
                                className="px-4 py-2"
                                onClick={() => onOpenChange(false)}
                            >
                                Cancel
                            </Button>
                            <Button
                                rounded="lg"
                                className="px-5 py-2"
                                type="submit"
                                disabled={!canSubmit}
                            >
                                {isSubmitting ? (
                                    <>
                                        Submitting
                                        <FaCircleNotch className="ml-1.5 size-4 animate-spin" aria-hidden="true"/>
                                    </>
                                ) : (
                                    queues.length > 1 ? `Request to ${queues.length} queues` : "Request"
                                )}
                            </Button>
                        </div>
                    </footer>
                </form>
            </DialogContent>
        </Dialog>
    );
};

export default RequestDialog;
