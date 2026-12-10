"use client";

import type {FC} from "react";
import Link from "next/link";
import {FaCircleNotch} from "react-icons/fa6";
import {MdCheck, MdClose, MdErrorOutline, MdMoreHoriz, MdOutlineChecklist} from "react-icons/md";
import type {Queue} from "@/types/queue";
import type {QueueRule, RequestCheckQueueResult, RequestCheckRuleResult} from "@/types/rule";
import {cn} from "@/lib/utils";
import {cleanBlockDetail, describeRule, LEADERBOARD_QUEUE_ID} from "@/lib/queue-rules";
import {getUserProfilePath} from "@/utils/beatmap-utils";
import {CompactQueueDescription} from "@/components/new/queues/description/queue-description-markdown";

interface RequestQueueCardProps {
    queue: Queue;
    rules: QueueRule[];
    rulesLoading?: boolean;
    rulesError?: boolean;
    checkResult?: RequestCheckQueueResult;
    isChecking: boolean;
    onRemove: (queue: Queue) => void;
}

const formatFallbackRuleLabel = (ruleType: string) => (
    ruleType.replace(/^beatmap_/, "").replace(/_/g, " ")
);

/** Compact queue card displaying queue metadata and live server-side rule verdicts. */
export const RequestQueueCard: FC<RequestQueueCardProps> = ({
    queue,
    rules,
    rulesLoading = false,
    rulesError = false,
    checkResult,
    isChecking,
    onRemove,
}) => {
    const verdictByRuleId = new Map<number, RequestCheckRuleResult>(
        (checkResult?.rules ?? []).map(item => [item.rule_id, item]),
    );
    const knownRuleIds = new Set(rules.map(rule => rule.id));
    const orphanVerdicts = isChecking
        ? []
        : (checkResult?.rules ?? []).filter(item => !knownRuleIds.has(item.rule_id));
    const failedRuleCount = (checkResult?.rules ?? []).filter(item => item.status === "fail").length;
    const isBlocked = Boolean(!isChecking && checkResult && !checkResult.eligible);
    const isPassing = Boolean(!isChecking && checkResult && checkResult.eligible);
    const queueReason = isBlocked && checkResult?.reason ? cleanBlockDetail(checkResult.reason) : null;
    // The leaderboard queue is not a modding queue, so it stays red as a warning whatever the verdict.
    const isLeaderboardQueue = queue.id === LEADERBOARD_QUEUE_ID;
    const hasRules = rules.length > 0 || orphanVerdicts.length > 0;

    return (
        <article
            className={cn(
                "flex flex-col overflow-hidden rounded-xl border transition-colors",
                isLeaderboardQueue
                    ? "border-red-500/60 bg-red-500/10 dark:border-red-500/50 dark:bg-red-500/10"
                    : cn(
                        "bg-tertiary-50 dark:bg-tertiary-950",
                        isBlocked
                            ? "border-red-500/45 bg-red-500/[0.03] dark:border-red-500/40"
                            : isPassing
                                ? "border-green-500/35"
                                : "border-tertiary-300 dark:border-tertiary-700",
                    ),
            )}
        >
            <div className="flex items-start gap-3 p-3">
                <div
                    className="size-10 shrink-0 rounded-lg bg-tertiary-300 bg-cover bg-center dark:bg-tertiary-800"
                    style={queue.user_profile?.avatar_url ? {backgroundImage: `url(${queue.user_profile.avatar_url})`} : undefined}
                    aria-hidden="true"
                />

                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                        <Link
                            href={`/queues/${queue.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="truncate text-sm font-semibold hover:underline"
                        >
                            {queue.name}
                        </Link>
                        <span
                            className={cn(
                                "size-1.5 shrink-0 rounded-full",
                                queue.is_open ? "bg-green-500" : "bg-red-500",
                            )}
                            title={queue.is_open ? "Open" : "Closed"}
                            aria-hidden="true"
                        />
                    </div>
                    <div className="truncate text-xs text-tertiary-600 dark:text-tertiary-400">
                        Owned by{" "}
                        <Link
                            href={getUserProfilePath(queue.user_id)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold hover:underline"
                        >
                            {queue.user_profile?.username || queue.user_id}
                        </Link>
                    </div>
                    {queue.description?.trim() && (
                        <CompactQueueDescription
                            description={queue.description}
                            className={cn(
                                "mt-1 text-xs",
                                isLeaderboardQueue ? "line-clamp-none text-red-800 dark:text-red-200" : "line-clamp-1",
                            )}
                        />
                    )}
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                    {isChecking ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-tertiary-200/80 px-2 py-0.5 text-xs font-semibold text-tertiary-700 dark:bg-tertiary-800 dark:text-tertiary-300">
                            <FaCircleNotch className="size-2.5 animate-spin" aria-hidden="true"/>
                            Checking
                        </span>
                    ) : isBlocked ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2 py-0.5 text-xs font-semibold text-red-700 dark:text-red-400">
                            <MdClose className="size-3.5" aria-hidden="true"/>
                            {failedRuleCount > 0
                                ? `${failedRuleCount} ${failedRuleCount === 1 ? "rule failed" : "rules failed"}`
                                : "Blocked"}
                        </span>
                    ) : isPassing ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-green-500/15 px-2 py-0.5 text-xs font-semibold text-green-800 dark:text-green-400">
                            <MdCheck className="size-3.5" aria-hidden="true"/>
                            Passes
                        </span>
                    ) : (
                        <span className="rounded-full bg-tertiary-200/70 px-2 py-0.5 text-xs font-semibold text-tertiary-700 dark:bg-tertiary-800 dark:text-tertiary-300">
                            {rulesLoading
                                ? "Loading rules"
                                : rulesError
                                    ? "Rules unavailable"
                                    : rules.length
                                        ? `${rules.length} ${rules.length === 1 ? "rule" : "rules"}`
                                        : "No rules"}
                        </span>
                    )}

                    <button
                        type="button"
                        onClick={() => onRemove(queue)}
                        aria-label={`Remove ${queue.name}`}
                        title={`Remove ${queue.name}`}
                        className="flex size-6 cursor-pointer items-center justify-center rounded-md text-tertiary-500 transition-colors hover:bg-tertiary-200 hover:text-tertiary-900 dark:hover:bg-tertiary-800 dark:hover:text-white"
                    >
                        <MdClose className="size-4" aria-hidden="true"/>
                    </button>
                </div>
            </div>

            {queueReason && (
                <div className="border-t border-red-500/20 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-300">
                    <div className="flex items-start gap-1.5">
                        <MdErrorOutline className="mt-0.5 size-3.5 shrink-0 text-red-500" aria-hidden="true"/>
                        <span>{queueReason}</span>
                    </div>
                </div>
            )}

            {hasRules && (
                <div className={cn(
                    "border-t px-3 py-2.5",
                    isLeaderboardQueue ? "border-red-500/25" : "border-tertiary-200 dark:border-tertiary-800",
                )}>
                    <div className="flex flex-col gap-1.5">
                        {rulesError && orphanVerdicts.length > 0 && (
                            <p className="text-[11px] text-tertiary-600 dark:text-tertiary-400">
                                Rule descriptions couldn&apos;t be loaded; showing server verdicts.
                            </p>
                        )}
                        <ul className="flex flex-col gap-1.5 text-xs">
                            {rules.map(rule => {
                                const {icon: RuleIcon, sentence} = describeRule(rule);
                                const verdict = isChecking ? undefined : verdictByRuleId.get(rule.id);
                                const failed = verdict?.status === "fail";
                                const passed = verdict?.status === "pass";
                                const deferred = verdict?.status === "deferred";
                                const failureDetail = failed && verdict.message ? cleanBlockDetail(verdict.message) : null;

                                return (
                                    <li
                                        key={rule.id}
                                        className={cn(
                                            "flex items-start gap-2 rounded-md transition-colors",
                                            failed && "bg-red-500/10 px-2 py-1 text-red-700 dark:text-red-300",
                                        )}
                                    >
                                        {failed ? (
                                            <MdClose className="mt-0.5 size-3.5 shrink-0 text-red-500" aria-label="Fails"/>
                                        ) : passed ? (
                                            <MdCheck className="mt-0.5 size-3.5 shrink-0 text-green-500" aria-label="Passes"/>
                                        ) : deferred ? (
                                            <MdMoreHoriz className="mt-0.5 size-3.5 shrink-0 text-tertiary-500" aria-label="Checked after submit"/>
                                        ) : (
                                            <RuleIcon className="mt-0.5 size-3.5 shrink-0 text-tertiary-500 dark:text-tertiary-400" aria-hidden="true"/>
                                        )}

                                        <div className="min-w-0 flex-1 leading-snug">
                                            <span className={cn(
                                                deferred && "text-tertiary-600 dark:text-tertiary-400",
                                                failed && "font-semibold",
                                            )}>
                                                {sentence}
                                            </span>
                                            {failureDetail && (
                                                <span className="mt-0.5 block text-[11px] font-medium text-red-600 dark:text-red-400">
                                                    {failureDetail}
                                                </span>
                                            )}
                                            {deferred && (
                                                <span className="ml-1.5 text-[11px] text-tertiary-600 dark:text-tertiary-400">
                                                    · {verdict.message || "Checked after you submit"}
                                                </span>
                                            )}
                                        </div>
                                    </li>
                                );
                            })}
                            {orphanVerdicts.map(verdict => {
                                const failed = verdict.status === "fail";
                                const passed = verdict.status === "pass";
                                const deferred = verdict.status === "deferred";
                                const detail = verdict.message ? cleanBlockDetail(verdict.message) : null;

                                return (
                                    <li
                                        key={`verdict-${verdict.rule_id}`}
                                        className={cn(
                                            "flex items-start gap-2 rounded-md transition-colors",
                                            failed && "bg-red-500/10 px-2 py-1 text-red-700 dark:text-red-300",
                                        )}
                                    >
                                        {failed ? (
                                            <MdClose className="mt-0.5 size-3.5 shrink-0 text-red-500" aria-label="Fails"/>
                                        ) : passed ? (
                                            <MdCheck className="mt-0.5 size-3.5 shrink-0 text-green-500" aria-label="Passes"/>
                                        ) : (
                                            <MdMoreHoriz className="mt-0.5 size-3.5 shrink-0 text-tertiary-500" aria-label="Checked after submit"/>
                                        )}
                                        <div className="min-w-0 flex-1 leading-snug">
                                            <span className={cn(
                                                "capitalize",
                                                deferred && "text-tertiary-600 dark:text-tertiary-400",
                                                failed && "font-semibold",
                                            )}>
                                                {formatFallbackRuleLabel(verdict.type)}
                                            </span>
                                            {failed && detail && (
                                                <span className="mt-0.5 block text-[11px] font-medium text-red-600 dark:text-red-400">
                                                    {detail}
                                                </span>
                                            )}
                                            {deferred && (
                                                <span className="ml-1.5 text-[11px] text-tertiary-600 dark:text-tertiary-400">
                                                    · {verdict.message || "Checked after you submit"}
                                                </span>
                                            )}
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                </div>
            )}
        </article>
    );
};

/** Placeholder shown when no queue is selected yet. */
export const RequestQueuePlaceholderCard: FC = () => (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-tertiary-300 bg-tertiary-50/70 px-4 py-8 text-center dark:border-tertiary-700 dark:bg-tertiary-950/60">
        <MdOutlineChecklist className="size-6 text-tertiary-400 dark:text-tertiary-500" aria-hidden="true"/>
        <div className="text-sm font-semibold text-tertiary-700 dark:text-tertiary-300">No queue selected</div>
        <p className="max-w-xs text-xs text-tertiary-600 dark:text-tertiary-400">
            Choose up to 3 open queues above to see each queue&apos;s details and verify its rules.
        </p>
    </div>
);
