import type {ReactNode} from "react";
import {MdInfoOutline} from "react-icons/md";

interface BeatmapsetInfoCardProps {
    children: ReactNode;
    title: string;
}

const BeatmapsetInfoCard = ({children, title}: BeatmapsetInfoCardProps) => (
    <div className="flex items-start gap-3 rounded bg-tertiary-100 p-4 dark:bg-tertiary-900">
        <MdInfoOutline aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-primary-500"/>
        <div className="flex flex-col gap-1">
            <span className="font-semibold">{title}</span>
            <span className="text-sm text-tertiary-600 dark:text-tertiary-300">{children}</span>
        </div>
    </div>
);

export default BeatmapsetInfoCard;
