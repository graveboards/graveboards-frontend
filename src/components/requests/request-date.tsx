import {MdCalendarToday} from "react-icons/md";

const dateFormat = new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
});

interface RequestDateProps {
    createdAt: string;
}

export const RequestDate = ({createdAt}: RequestDateProps) => {
    const date = new Date(createdAt);

    if (!Number.isFinite(date.getTime())) return null;

    const formattedDate = dateFormat.format(date);

    return (
        <time dateTime={createdAt}
              aria-label={`Requested on ${formattedDate}`}
              title={`Requested on ${formattedDate}`}
              className="flex items-center gap-1 whitespace-nowrap text-xs text-tertiary-600 dark:text-tertiary-400">
            <MdCalendarToday className="size-3 shrink-0" aria-hidden="true"/>
            {formattedDate}
        </time>
    );
};
