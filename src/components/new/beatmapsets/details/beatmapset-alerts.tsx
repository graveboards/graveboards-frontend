import {MdDeleteOutline, MdWarningAmber} from "react-icons/md";
import type {BeatmapsetSnapshot} from "@/types/beatmapset";

interface BeatmapsetAlertsProps {
    beatmapset: BeatmapsetSnapshot;
}

const BeatmapsetAlerts = ({beatmapset}: BeatmapsetAlertsProps) => {
    const availabilityInformation = beatmapset.availability?.more_information?.trim();
    const hasAvailabilityNotice = Boolean(
        beatmapset.availability?.download_disabled || availabilityInformation,
    );

    if (!beatmapset.deleted_at && !hasAvailabilityNotice) {
        return null;
    }

    return (
        <section aria-label="Beatmapset notices" className="flex flex-col gap-3">
            {beatmapset.deleted_at && (
                <div
                    className="flex items-start gap-3 rounded-sm border border-red-500/40 bg-red-50 px-4 py-3 text-sm text-red-950 dark:bg-red-950/30 dark:text-red-100"
                    role="alert"
                >
                    <MdDeleteOutline aria-hidden className="mt-0.5 size-5 shrink-0 text-red-500"/>
                    <p>
                        The original beatmap was removed from osu! and has been preserved by Graveboards.
                    </p>
                </div>
            )}

            {hasAvailabilityNotice && (
                <div
                    className="flex items-start gap-3 rounded-sm border border-amber-500/40 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:bg-amber-950/30 dark:text-amber-100"
                    role="status"
                >
                    <MdWarningAmber aria-hidden className="mt-0.5 size-5 shrink-0 text-amber-500"/>
                    <p>
                        {beatmapset.availability?.download_disabled
                            ? "Downloads for this beatmapset are unavailable on osu!."
                            : "This beatmapset has an availability notice."
                        }
                        {availabilityInformation ? ` ${availabilityInformation}` : null}
                    </p>
                </div>
            )}
        </section>
    );
};

export default BeatmapsetAlerts;
