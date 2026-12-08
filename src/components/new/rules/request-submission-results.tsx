import type {FC} from "react";
import {MdCheck, MdClose} from "react-icons/md";
import {cleanBlockDetail} from "@/lib/queue-rules";

export interface SubmissionOutcome {
    queueName: string;
    ok: boolean;
    reason?: string;
}

export const RequestSubmissionResults: FC<{outcomes: SubmissionOutcome[]}> = ({outcomes}) => (
    <ul className="flex max-w-sm flex-col gap-2 text-sm">
        {outcomes.map(outcome => (
            <li key={outcome.queueName} className="flex items-start gap-2">
                {outcome.ok
                    ? <MdCheck className="mt-0.5 size-4 shrink-0 text-green-600" aria-hidden="true"/>
                    : <MdClose className="mt-0.5 size-4 shrink-0 text-red-600" aria-hidden="true"/>}
                <span className="min-w-0">
                    <span className="block font-semibold">{outcome.queueName}</span>
                    <span className={outcome.ok ? "block text-tertiary-600" : "block text-red-600"}>
                        {outcome.ok ? "Requested" : outcome.reason ? cleanBlockDetail(outcome.reason) : "The request could not be sent."}
                    </span>
                </span>
            </li>
        ))}
    </ul>
);
