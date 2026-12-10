"use client";

import {type FC, useCallback, useEffect, useMemo, useState} from "react";
import BeatmapDifficultyTimeline from "@/components/new/beatmapsets/difficulty/beatmap-difficulty-timeline";
import BeatmapsetDifficultyTabs from "@/components/new/beatmapsets/navigation/beatmapset-difficulty-tabs";
import BeatmapsetModeSelector from "@/components/new/beatmapsets/navigation/beatmapset-mode-selector";
import BeatmapHeader from "@/components/new/beatmapsets/page/beatmap-header";
import BeatmapsetAlerts from "@/components/new/beatmapsets/details/beatmapset-alerts";
import BeatmapsetOverview from "@/components/new/beatmapsets/page/beatmapset-overview";
import BeatmapsetPageHeader from "@/components/new/beatmapsets/page/beatmapset-page-header";
import type {BeatmapSnapshot} from "@/types/beatmap";
import type {BeatmapsetSnapshot} from "@/types/beatmapset";
import type {User} from "@/types/user";
import {
    findBeatmapById,
    getBeatmapPath,
    getRecommendedBeatmap,
    parseBeatmapHash,
} from "@/utils/beatmap-utils";
import PageContent from "@/components/new/layout/page-content";

interface BeatmapsetPageContentProps {
    beatmapset: BeatmapsetSnapshot;
    histories: Record<number, BeatmapSnapshot[]>;
    user?: User | null;
}

export const BeatmapsetPageContent: FC<BeatmapsetPageContentProps> = ({
                                                                          beatmapset,
                                                                          histories,
                                                                          user,
                                                                      }) => {
    const sortedBeatmaps = useMemo(
        () => [...beatmapset.beatmap_snapshots].sort(
            (a, b) => a.difficulty_rating - b.difficulty_rating,
        ),
        [beatmapset.beatmap_snapshots],
    );
    const defaultBeatmap = useMemo(
        () => getRecommendedBeatmap(sortedBeatmaps, user) ?? sortedBeatmaps[0],
        [sortedBeatmaps, user],
    );
    const [selectedBeatmap, setSelectedBeatmap] = useState<BeatmapSnapshot | undefined>(defaultBeatmap);
    const [hashResolved, setHashResolved] = useState(false);
    const activeBeatmap = selectedBeatmap ?? defaultBeatmap;
    const activeModeBeatmaps = useMemo(
        () => activeBeatmap ? sortedBeatmaps.filter((beatmap) => beatmap.mode === activeBeatmap.mode) : [],
        [activeBeatmap, sortedBeatmaps],
    );
    const beatmapsetId = beatmapset.beatmapset_id ?? beatmapset.id;
    const activeId = activeBeatmap ? (activeBeatmap.beatmap_id ?? activeBeatmap.id) : undefined;

    const handleSelectBeatmap = useCallback((beatmap: BeatmapSnapshot) => {
        const beatmapId = beatmap.beatmap_id ?? beatmap.id;
        const latestSnapshot = findBeatmapById(sortedBeatmaps, beatmapId);
        const hydratedBeatmap = latestSnapshot ? {
            ...latestSnapshot,
            ...beatmap,
            beatmap_tags: beatmap.beatmap_tags ?? latestSnapshot.beatmap_tags,
            beatmapset_snapshots: beatmap.beatmapset_snapshots ?? latestSnapshot.beatmapset_snapshots,
            leaderboard: beatmap.leaderboard ?? latestSnapshot.leaderboard,
            owner_profiles: beatmap.owner_profiles ?? latestSnapshot.owner_profiles,
        } : beatmap;
        const targetUrl = getBeatmapPath(beatmap, beatmapsetId);

        setSelectedBeatmap(hydratedBeatmap);

        if (`${window.location.pathname}${window.location.hash}` !== targetUrl) {
            window.history.replaceState(window.history.state, "", targetUrl);
        }
    }, [beatmapsetId, sortedBeatmaps]);
    const handleSelectMode = useCallback((mode: BeatmapSnapshot["mode"]) => {
        const modeBeatmaps = sortedBeatmaps.filter((beatmap) => beatmap.mode === mode);
        const nextBeatmap = getRecommendedBeatmap(modeBeatmaps, user) ?? modeBeatmaps[0];

        if (nextBeatmap) {
            handleSelectBeatmap(nextBeatmap);
        }
    }, [handleSelectBeatmap, sortedBeatmaps, user]);
    const resolveHashBeatmap = useCallback((hash: string) => {
        const selection = parseBeatmapHash(hash);

        if (!selection) {
            return undefined;
        }

        const selectedBeatmap = selection.beatmapId === undefined
            ? undefined
            : findBeatmapById(sortedBeatmaps, selection.beatmapId);

        if (selectedBeatmap?.mode === selection.mode) {
            return selectedBeatmap;
        }

        const modeBeatmaps = sortedBeatmaps.filter((beatmap) => beatmap.mode === selection.mode);
        return getRecommendedBeatmap(modeBeatmaps, user) ?? modeBeatmaps[0];
    }, [sortedBeatmaps, user]);

    useEffect(() => {
        const hashBeatmap = resolveHashBeatmap(window.location.hash);

        if (hashBeatmap) {
            setSelectedBeatmap(hashBeatmap);
        }

        setHashResolved(true);
    }, [resolveHashBeatmap]);

    useEffect(() => {
        if (!hashResolved || !activeBeatmap) {
            return;
        }

        const targetUrl = getBeatmapPath(activeBeatmap, beatmapsetId);

        if (`${window.location.pathname}${window.location.hash}` !== targetUrl) {
            window.history.replaceState(window.history.state, "", targetUrl);
        }
    }, [activeBeatmap, beatmapsetId, hashResolved]);

    useEffect(() => {
        const handleLocationChange = () => {
            const hashBeatmap = resolveHashBeatmap(window.location.hash);

            if (hashBeatmap) {
                setSelectedBeatmap(hashBeatmap);
            }
        };

        window.addEventListener("hashchange", handleLocationChange);
        window.addEventListener("popstate", handleLocationChange);
        return () => {
            window.removeEventListener("hashchange", handleLocationChange);
            window.removeEventListener("popstate", handleLocationChange);
        };
    }, [resolveHashBeatmap]);

    if (!activeBeatmap || activeId === undefined) {
        return (
            <PageContent className="flex flex-col gap-6 px-0">
                <BeatmapsetPageHeader beatmapset={beatmapset} modeSelector={null}/>
                <div className="container mx-auto flex flex-col gap-6 px-4">
                    <BeatmapsetAlerts beatmapset={beatmapset}/>
                    <p className="text-sm text-tertiary-600 dark:text-tertiary-400">
                        No difficulties are currently available for this beatmapset.
                    </p>
                </div>
            </PageContent>
        );
    }

    return (
        <PageContent className="flex flex-col gap-6 px-0">
            <BeatmapsetPageHeader
                activeBeatmap={activeBeatmap}
                beatmapset={beatmapset}
                modeSelector={(
                    <BeatmapsetModeSelector
                        activeMode={activeBeatmap.mode}
                        beatmaps={sortedBeatmaps}
                        onSelectMode={handleSelectMode}
                    />
                )}
            />
            <BeatmapsetDifficultyTabs
                activeBeatmapId={activeId}
                activeSnapshotNumber={activeBeatmap.snapshot_number}
                beatmaps={activeModeBeatmaps}
                beatmapsetId={beatmapsetId}
                histories={histories}
                onSelectBeatmap={handleSelectBeatmap}
            />

            <div className="container mx-auto flex flex-col gap-6 px-4">
                <BeatmapsetAlerts beatmapset={beatmapset}/>
                <BeatmapHeader beatmap={activeBeatmap} beatmapset={beatmapset}/>
                <BeatmapDifficultyTimeline beatmap={activeBeatmap}/>
                <BeatmapsetOverview
                    beatmap={activeBeatmap}
                    beatmapset={beatmapset}
                />
            </div>
        </PageContent>
    );
};

export default BeatmapsetPageContent;
