"use client";

import {MdCalendarToday} from "react-icons/md";
import {createMetadataFormat, useMetadataFormat} from "@/hooks/use-metadata-format";

const exactFormat = createMetadataFormat({metadataLanguage: "romanised", dateStyle: "absolute"});

interface RequestDateProps {
    createdAt: string;
}

export const RequestDate = ({createdAt}: RequestDateProps) => {
    const format = useMetadataFormat();
    const formattedDate = format.date(createdAt);

    if (!formattedDate) return null;

    // The tooltip keeps the calendar date when the label is relative.
    const label = `Requested on ${exactFormat.date(createdAt)}`;

    return (
        <time dateTime={createdAt}
              aria-label={label}
              title={label}
              className="flex items-center gap-1 whitespace-nowrap text-xs text-tertiary-600 dark:text-tertiary-400">
            <MdCalendarToday className="size-3 shrink-0" aria-hidden="true"/>
            {formattedDate}
        </time>
    );
};
