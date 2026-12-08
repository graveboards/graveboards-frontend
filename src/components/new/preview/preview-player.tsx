"use client";

import ArtistLabel from "@/components/new/beatmapsets/details/artist-label";
import Link from "next/link";
import {getUserProfilePath} from "@/utils/beatmap-utils";
import React, {useCallback, useEffect, useRef, useState} from "react";
import {useBeatmapPreview} from "@/context/preview-context";
import {
    MdClose,
    MdErrorOutline,
    MdFullscreen,
    MdFullscreenExit,
    MdHistory,
    MdLibraryMusic,
    MdLockOutline,
    MdMusicNote,
    MdRefresh,
} from "react-icons/md";
import {useTime} from "@/context/time-context";
import PreviewPlayerVolume from "@/components/new/preview/preview-player-volume";
import PreviewPlayerControls from "@/components/new/preview/preview-player-controls";
import PreviewPlayerDifficultySelect from "@/components/new/preview/preview-player-difficulty-select";
import {cn} from "@/lib/utils";
import PreviewPlayerResizeHandles from "@/components/new/preview/preview-player-resize-handles";
import PreviewPlayerSettings from "@/components/new/preview/preview-player-settings";
import {updatePreferences, usePreferences, type PlayerSize} from "@/lib/preferences";
import {useMetadataFormat} from "@/hooks/use-metadata-format";
import ModToggles from "@/components/new/mods/mod-toggles";
import {useAuth} from "@/context/auth-context";
import {useFullAudio} from "@/hooks/use-full-audio";

const CANVAS_WIDTH = 640;
const CANVAS_HEIGHT = 480;
const AUDIO_SYNC_TOLERANCE_MS = 120;
const MAX_BACKGROUND_BLUR_PX = 24;
/** Minimum blur added per unit of upscaling once the player exceeds the cover artwork's natural size. */
const FORCED_BLUR_PER_SCALE_PX = 8;

type TimelineMode = "pending" | "audio" | "beatmap";

const PreviewPlayer = () => {
    const asideRef = useRef<HTMLElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const canvasViewportRef = useRef<HTMLDivElement | null>(null);
    const clipAudioRef = useRef<HTMLAudioElement>(null);
    const fullAudioRef = useRef<HTMLAudioElement>(null);
    /** The element in use: the whole song once it is ready, the preview clip until then. */
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const audioStartTimeRef = useRef(0);
    const syncedSeekRevisionRef = useRef(0);
    const handoverTimestampRef = useRef<number | null>(null);
    const audioPlayPendingRef = useRef(false);
    const timelineModeRef = useRef<TimelineMode>("pending");
    const timelineBeatmapKeyRef = useRef<string | null>(null);

    const [canvasSize, setCanvasSize] = useState({height: CANVAS_HEIGHT, width: CANVAS_WIDTH});
    const [coverSize, setCoverSize] = useState<{url: string; width: number; height: number} | null>(null);
    const [clipReady, setClipReady] = useState(false);
    const [clipDuration, setClipDuration] = useState(0);
    const [clipError, setClipError] = useState<string | null>(null);
    const [loadedFullAudio, setLoadedFullAudio] = useState<{url: string; duration: number} | null>(null);
    const [waitTimedOutKey, setWaitTimedOutKey] = useState<string | null>(null);
    const [isExpanded, setIsExpanded] = useState(false);
    const [draggedSize, setDraggedSize] = useState<PlayerSize | null>(null);
    const {
        autoStart,
        loopPreview,
        fullAudio: fullAudioEnabled,
        fullAudioMode,
        playbackRate,
        backgroundDim,
        backgroundBlur,
        playerSize,
    } = usePreferences();
    const format = useMetadataFormat();
    const {isAuthenticated} = useAuth();

    const {
        timestamp,
        setTimestamp,
        totalLength,
        setTotalLength,
        isRunning,
        start,
        stop,
        reset,
        setLoopRange,
        setClockSource,
        seekRevision,
        settleSeek,
    } = useTime();
    const timestampRef = useRef(timestamp);
    timestampRef.current = timestamp;
    const {
        selection,
        difficulties,
        difficultiesLoading,
        selectDifficulty,
        clearBeatmap,
        retryPreview,
        previewerRef,
        initializePreviewer,
        gameplayStatus,
        gameplayError,
        gameplayNotice,
        metadata,
        beatmapLength,
        previewTime,
        previewRevision,
        volume,
    } = useBeatmapPreview();
    const previewTimeRef = useRef(previewTime);
    previewTimeRef.current = previewTime;
    const selectedBeatmapKey = selection
        ? `${selection.beatmapId}:${selection.snapshotNumber}`
        : null;
    const selectedBeatmapsetKey = selection
        ? `${selection.beatmapsetId}:${selection.beatmapsetSnapshotNumber}`
        : null;
    const fullAudioRequested = isAuthenticated && fullAudioEnabled && selection?.mode === "osu";
    const {
        url: fullAudioUrl,
        preparing: fullAudioPreparing,
        loading: fullAudioLoading,
    } = useFullAudio(
        selection?.beatmapsetId,
        selection?.beatmapId,
        fullAudioRequested,
    );
    const fullAudioDuration = fullAudioUrl && loadedFullAudio?.url === fullAudioUrl ? loadedFullAudio.duration : 0;
    const fullAudioElementPending = Boolean(fullAudioUrl) && loadedFullAudio?.url !== fullAudioUrl;
    const hasBeatmapTimeline = gameplayStatus === "ready" && beatmapLength > 0;
    const shouldUseAudioTimeline = (
        gameplayStatus === "restricted"
        || gameplayStatus === "unsupported"
        || gameplayStatus === "error"
        || (gameplayStatus === "ready" && beatmapLength <= 0)
    );
    const waitTimedOut = Boolean(selectedBeatmapsetKey) && waitTimedOutKey === selectedBeatmapsetKey;
    const waitingForFullAudio = (
        fullAudioMode === "wait"
        && fullAudioRequested
        && !shouldUseAudioTimeline
        && timelineModeRef.current === "pending"
        && !waitTimedOut
        && (fullAudioLoading || fullAudioElementPending)
    );
    // Without gameplay the timeline is the clip itself, and nothing says where the clip sits in the whole song.
    const usesFullAudio = !shouldUseAudioTimeline && fullAudioDuration > 0 && (
        timelineModeRef.current === "beatmap"
        || (timelineModeRef.current === "pending" && hasBeatmapTimeline)
    );
    const audioReady = usesFullAudio || clipReady;
    const audioDuration = usesFullAudio ? fullAudioDuration : clipDuration;
    const audioError = usesFullAudio ? null : clipError;
    // Where the audio begins on a gameplay timeline: the clip at the preview point, the whole song at zero.
    const audioOffset = usesFullAudio ? 0 : previewTime;
    const fallbackToClip = useCallback(() => {
        const failedAudio = fullAudioRef.current;
        const wasUsingFullAudio = usesFullAudio || (failedAudio !== null && audioRef.current === failedAudio);
        const currentPosition = failedAudio && !failedAudio.paused && !failedAudio.ended
            ? audioStartTimeRef.current + failedAudio.currentTime * 1000
            : timestampRef.current;

        failedAudio?.pause();
        // Record duration 0 for this URL so a stray `canplay` event cannot re-arm a broken stream.
        setLoadedFullAudio(fullAudioUrl ? {url: fullAudioUrl, duration: 0} : null);

        if (!wasUsingFullAudio || timelineModeRef.current !== "beatmap") {
            return;
        }

        const clipStart = previewTimeRef.current;
        const clipEnd = clipStart + clipDuration;
        const isInsideClip = clipDuration > 0
            && currentPosition >= clipStart
            && currentPosition < clipEnd;

        if (isInsideClip) {
            handoverTimestampRef.current = currentPosition;
        } else if (!clipError) {
            handoverTimestampRef.current = null;
            setTimestamp(clipStart);
        }
    }, [clipDuration, clipError, fullAudioUrl, setTimestamp, usesFullAudio]);
    const handleAudioPlayError = useCallback((audio: HTMLAudioElement, error: unknown) => {
        if (audioRef.current !== audio) {
            return;
        }

        audioPlayPendingRef.current = false;
        if (typeof error === "object" && error !== null && "name" in error && error.name === "AbortError") {
            return;
        }

        if (audio === fullAudioRef.current) {
            fallbackToClip();
        } else {
            stop();
        }
    }, [fallbackToClip, stop]);
    const renderPreviewFrame = useCallback((time: number) => {
        const canvas = canvasRef.current;
        const context = canvas?.getContext("2d");
        const previewer = previewerRef.current;

        if (!canvas || !context || !previewer) {
            return;
        }

        context.save();
        context.setTransform(1, 0, 0, 1, 0, 0);
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.restore();
        previewer.render(time);
    }, [previewerRef]);
    const redrawCurrentFrame = useCallback(() => {
        // Until the audio settles the clock is still at zero, so keep showing the preview point.
        renderPreviewFrame(timelineModeRef.current === "beatmap"
            ? timestampRef.current
            : previewTimeRef.current);
    }, [renderPreviewFrame]);

    useEffect(() => {
        if (canvasRef.current) {
            initializePreviewer(canvasRef.current);
        }
    }, [initializePreviewer, selectedBeatmapsetKey]);

    useEffect(() => {
        const viewport = canvasViewportRef.current;

        if (!viewport) {
            return;
        }

        const resizeCanvas = () => {
            if (viewport.clientWidth <= 0 || viewport.clientHeight <= 0) {
                return;
            }

            const width = viewport.clientWidth;
            const height = viewport.clientHeight;
            const devicePixelRatio = window.devicePixelRatio || 1;
            const previewer = previewerRef.current;

            setCanvasSize({height, width});

            if (previewer) {
                previewer.resize(width, height, devicePixelRatio);

                redrawCurrentFrame();
            }
        };
        const observer = new ResizeObserver(resizeCanvas);

        resizeCanvas();
        observer.observe(viewport);
        return () => observer.disconnect();
    }, [initializePreviewer, isExpanded, previewerRef, redrawCurrentFrame, selectedBeatmapsetKey]);

    useEffect(() => {
        const coverUrl = selection?.coverUrl;

        if (!coverUrl) {
            return;
        }

        let cancelled = false;
        const image = new Image();
        const recordSize = () => {
            if (!cancelled && image.naturalWidth > 0 && image.naturalHeight > 0) {
                setCoverSize({url: coverUrl, width: image.naturalWidth, height: image.naturalHeight});
            }
        };

        image.onload = recordSize;
        image.src = coverUrl;
        if (image.complete) {
            recordSize();
        }

        return () => {
            cancelled = true;
            image.onload = null;
        };
    }, [selection?.coverUrl]);

    useEffect(() => {
        if (previewRevision > 0) {
            redrawCurrentFrame();
        }
    }, [previewRevision, redrawCurrentFrame]);

    // Removing or replacing the full-song element drops its readiness until the new element fires `canplay`.
    useEffect(() => {
        setLoadedFullAudio((current) => (fullAudioUrl && current?.url === fullAudioUrl ? current : null));
    }, [fullAudioUrl]);

    // Runs before the effects below, which all drive `audioRef`.
    useEffect(() => {
        const activeAudio = (usesFullAudio ? fullAudioRef : clipAudioRef).current;

        if (audioRef.current !== activeAudio) {
            const previousAudio = audioRef.current;

            // The clock followed the element that was playing, so the next one starts where that one stopped.
            if (previousAudio && !previousAudio.paused && !previousAudio.ended) {
                if (!shouldUseAudioTimeline) {
                    handoverTimestampRef.current = audioStartTimeRef.current + previousAudio.currentTime * 1000;
                }
                previousAudio.pause();
            }

            audioRef.current = activeAudio;
            audioPlayPendingRef.current = false;
        }
    });

    useEffect(() => {
        setClockSource(() => {
            // Keep the timeline parked at the handover position until the replacement element can play.
            if (handoverTimestampRef.current !== null) {
                return handoverTimestampRef.current;
            }

            const audio = audioRef.current;

            // A paused or finished element says nothing about where the timeline is.
            return audio && !audio.paused && !audio.ended
                ? audioStartTimeRef.current + audio.currentTime * 1000
                : null;
        });

        return () => setClockSource(null);
    }, [setClockSource]);

    useEffect(() => {
        reset();
        setTotalLength(0);
        setClipReady(false);
        setClipDuration(0);
        setClipError(null);
        setWaitTimedOutKey(null);
        handoverTimestampRef.current = null;
        audioPlayPendingRef.current = false;
        timelineModeRef.current = "pending";
        timelineBeatmapKeyRef.current = null;

        if (selectedBeatmapsetKey) {
            clipAudioRef.current?.load();
        }
    }, [reset, selectedBeatmapsetKey, selection?.previewUrl, setTotalLength]);

    useEffect(() => {
        for (const audio of [clipAudioRef.current, fullAudioRef.current]) {
            if (audio) {
                audio.volume = volume;
            }
        }
    }, [fullAudioUrl, selectedBeatmapsetKey, volume]);

    useEffect(() => {
        for (const audio of [clipAudioRef.current, fullAudioRef.current]) {
            if (audio) {
                // `load()` restores the default rate, so both have to follow the setting.
                audio.defaultPlaybackRate = playbackRate;
                audio.playbackRate = playbackRate;
            }
        }
    }, [audioReady, fullAudioUrl, playbackRate, selectedBeatmapsetKey]);

    useEffect(() => {
        const clipIsAvailable = clipReady && clipDuration > 0;

        if (!selectedBeatmapsetKey || clipIsAvailable || clipError) {
            return;
        }

        const timeout = window.setTimeout(() => {
            if (!clipReady || clipDuration <= 0) {
                setClipError("The audio preview took too long to load.");
            }
        }, 15_000);

        return () => window.clearTimeout(timeout);
    }, [clipDuration, clipError, clipReady, selectedBeatmapsetKey]);

    useEffect(() => {
        if (!waitingForFullAudio || !selectedBeatmapsetKey) {
            return;
        }

        const timeout = window.setTimeout(() => {
            setWaitTimedOutKey(selectedBeatmapsetKey);
        }, 15_000);

        return () => window.clearTimeout(timeout);
    }, [selectedBeatmapsetKey, waitingForFullAudio]);

    useEffect(() => {
        if (!selectedBeatmapKey) {
            return;
        }

        const audioHasSettled = !waitingForFullAudio && ((audioReady && audioDuration > 0) || Boolean(audioError));
        const beatmapTimelineChanged = timelineBeatmapKeyRef.current !== selectedBeatmapKey;

        if (
            hasBeatmapTimeline
            && audioHasSettled
            && (timelineModeRef.current !== "beatmap" || beatmapTimelineChanged)
        ) {
            const wasPending = timelineModeRef.current === "pending";
            const audioPosition = audioReady && audioDuration > 0
                ? (audioRef.current?.currentTime ?? 0) * 1000
                : 0;
            const timelineLength = Math.max(beatmapLength, audioOffset + audioDuration);
            // A new preview starts at the preview point; a later change keeps the audio where it is.
            const initialTimestamp = Math.min(
                wasPending ? previewTime : audioOffset + audioPosition,
                timelineLength,
            );

            timelineModeRef.current = "beatmap";
            timelineBeatmapKeyRef.current = selectedBeatmapKey;
            setTotalLength(timelineLength);
            setTimestamp(initialTimestamp);

            if (wasPending ? autoStart : isRunning) {
                start();
            }
            return;
        }

        if (hasBeatmapTimeline && timelineModeRef.current === "beatmap") {
            // The whole song can replace the clip after the timeline started, and it is longer.
            setTotalLength(Math.max(beatmapLength, audioOffset + audioDuration));
            return;
        }

        if (shouldUseAudioTimeline && audioReady && audioDuration > 0) {
            // A switch between audio-only sets starts from the previous clip's length, so keep following the audio.
            setTotalLength(audioDuration);

            if (timelineModeRef.current === "audio") {
                return;
            }

            const wasPending = timelineModeRef.current === "pending";
            const clipTime = audioRef.current?.ended ? 0 : (audioRef.current?.currentTime ?? 0) * 1000;
            const audioTimestamp = clipTime >= audioDuration ? 0 : clipTime;

            timelineModeRef.current = "audio";
            handoverTimestampRef.current = null;
            setTimestamp(wasPending ? 0 : audioTimestamp);

            if (wasPending ? autoStart : isRunning) {
                start();
            }
        }
    }, [
        audioDuration,
        audioError,
        audioOffset,
        audioReady,
        autoStart,
        beatmapLength,
        hasBeatmapTimeline,
        isRunning,
        previewTime,
        selectedBeatmapKey,
        setTimestamp,
        setTotalLength,
        shouldUseAudioTimeline,
        start,
        waitingForFullAudio,
    ]);

    useEffect(() => {
        const mode = timelineModeRef.current;
        const start = mode === "beatmap" ? audioOffset : 0;

        setLoopRange(loopPreview && mode !== "pending" && audioDuration > 0 && !audioError
            ? {start, end: start + audioDuration}
            : null);
    }, [audioDuration, audioError, audioOffset, loopPreview, selectedBeatmapKey, setLoopRange, totalLength]);

    useEffect(() => {
        if (
            gameplayStatus === "ready"
            && timelineModeRef.current === "beatmap"
            && totalLength > 0
        ) {
            renderPreviewFrame(timestamp);
        }
    }, [gameplayStatus, renderPreviewFrame, timestamp, totalLength]);

    useEffect(() => {
        const audio = audioRef.current;
        const jumped = seekRevision !== syncedSeekRevisionRef.current;
        const pendingHandover = jumped ? null : handoverTimestampRef.current;
        const handedOver = pendingHandover !== null;
        const position = pendingHandover ?? timestamp;

        if (jumped) {
            handoverTimestampRef.current = null;
        }

        if (!audio) {
            handoverTimestampRef.current = null;
            syncedSeekRevisionRef.current = seekRevision;
            settleSeek(seekRevision);
            audioPlayPendingRef.current = false;
            return;
        }

        const mediaDuration = audio.duration;
        const mediaIsReady = audioReady
            && audio.readyState > HTMLMediaElement.HAVE_NOTHING
            && Number.isFinite(mediaDuration)
            && mediaDuration > 0;

        if (!mediaIsReady || audioDuration <= 0 || audioError) {
            if (audioError) {
                handoverTimestampRef.current = null;
            }
            syncedSeekRevisionRef.current = seekRevision;
            settleSeek(seekRevision);
            if (!audio.paused) {
                audio.pause();
            }
            audioPlayPendingRef.current = false;
            return;
        }

        handoverTimestampRef.current = null;

        const audioStartTime = timelineModeRef.current === "beatmap" ? audioOffset : 0;
        const audioEndTime = audioStartTime + audioDuration;
        const isInsideAudioWindow = (
            position >= audioStartTime
            && position < audioEndTime
        );
        // While the audio plays the clock follows it, so the two only disagree after a jump. Moving the
        // audio to a timestamp that a slow frame left behind is what made it stutter.
        const audioLeadsClock = !audio.paused && !audio.ended && !jumped && !handedOver;
        // Outside its window the audio waits at the nearer end.
        const expectedAudioTime = isInsideAudioWindow
            ? (position - audioStartTime) / 1000
            : position < audioStartTime ? 0 : audioDuration / 1000;
        const targetAudioTime = Math.min(expectedAudioTime, mediaDuration);

        audioStartTimeRef.current = audioStartTime;

        if (jumped || handedOver) {
            if (audio.currentTime !== targetAudioTime) {
                audio.currentTime = targetAudioTime;
            }
        } else if (!audioLeadsClock && Math.abs(audio.currentTime - targetAudioTime) * 1000 > AUDIO_SYNC_TOLERANCE_MS) {
            audio.currentTime = targetAudioTime;
        }

        // Every path above leaves the audio where this timestamp wants it, so the clock may follow it again.
        syncedSeekRevisionRef.current = seekRevision;
        settleSeek(seekRevision);

        const isAtAudioEnd = audio.ended
            && audio.duration - audio.currentTime <= AUDIO_SYNC_TOLERANCE_MS / 1000;

        if (isRunning && isInsideAudioWindow && !isAtAudioEnd) {
            if (audio.paused && !audioPlayPendingRef.current) {
                audioPlayPendingRef.current = true;
                void audio.play()
                    .then(() => {
                        if (audioRef.current === audio) {
                            audioPlayPendingRef.current = false;
                        }
                    })
                    .catch((error: unknown) => handleAudioPlayError(audio, error));
            }
        } else {
            if (!audio.paused) {
                audio.pause();
            }
            audioPlayPendingRef.current = false;
        }
    }, [
        audioDuration,
        audioError,
        audioOffset,
        audioReady,
        handleAudioPlayError,
        isRunning,
        seekRevision,
        selection?.beatmapId,
        selection?.snapshotNumber,
        settleSeek,
        timestamp,
        usesFullAudio,
    ]);

    if (!selection) {
        return null;
    }

    const names = {
        title: metadata?.title || selection.title,
        // The card's own original names come first: older .osu files carry none.
        title_unicode: selection.titleUnicode || metadata?.titleUnicode,
        artist: metadata?.artist || selection.artist,
        artist_unicode: selection.artistUnicode || metadata?.artistUnicode,
    };
    const displayTitle = format.title(names);
    const displayArtist = format.artist(names);
    const size = isExpanded ? null : draggedSize ?? playerSize;
    const naturalCoverSize = selection.coverUrl && coverSize?.url === selection.coverUrl ? coverSize : null;
    const coverScale = naturalCoverSize
        ? Math.max(canvasSize.width / naturalCoverSize.width, canvasSize.height / naturalCoverSize.height)
        : 1;
    const forcedBlurPx = coverScale > 1
        ? Math.min(MAX_BACKGROUND_BLUR_PX, (coverScale - 1) * FORCED_BLUR_PER_SCALE_PX)
        : 0;
    const blurRadiusPx = Math.max(backgroundBlur * MAX_BACKGROUND_BLUR_PX, forcedBlurPx);
    const selectedDifficulty = difficulties.find((difficulty) => (
        difficulty.beatmapId === selection.beatmapId
        && difficulty.snapshotNumber === selection.snapshotNumber
    )) ?? {
        beatmapId: selection.beatmapId,
        snapshotNumber: selection.snapshotNumber,
        mode: selection.mode,
        version: selection.version,
        difficultyRating: selection.difficultyRating,
    };
    const selectableDifficulties = selection.mode === "osu"
        ? difficulties.filter((difficulty) => difficulty.mode === "osu")
        : [selectedDifficulty];
    const timelineStart = timelineModeRef.current === "beatmap" ? previewTime : 0;
    const audioWindowStart = timelineModeRef.current === "beatmap" ? audioOffset : 0;
    const audioWindowEnd = audioWindowStart + audioDuration;
    const controlsDisabled = totalLength <= 0;
    const playTimeline = (playbackTimestamp: number) => {
        const audio = audioRef.current;
        const canPlayAudio = audio
            && audioReady
            && audioDuration > 0
            && !audioError
            && audio.readyState > HTMLMediaElement.HAVE_NOTHING
            && Number.isFinite(audio.duration)
            && audio.duration > 0
            && playbackTimestamp >= audioWindowStart
            && playbackTimestamp < audioWindowEnd;

        if (canPlayAudio) {
            const expectedAudioTime = (playbackTimestamp - audioWindowStart) / 1000;

            if (Math.abs(audio.currentTime - expectedAudioTime) * 1000 > AUDIO_SYNC_TOLERANCE_MS) {
                audio.currentTime = Math.min(expectedAudioTime, audio.duration);
            }

            audioPlayPendingRef.current = true;
            void audio.play()
                .then(() => {
                    if (audioRef.current === audio) {
                        audioPlayPendingRef.current = false;
                    }
                })
                .catch((error: unknown) => handleAudioPlayError(audio, error));
        } else {
            audio?.pause();
            audioPlayPendingRef.current = false;
        }

        start();
    };
    const pauseTimeline = () => {
        stop();
        audioRef.current?.pause();
        audioPlayPendingRef.current = false;
    };
    const retryAudio = () => {
        setClipError(null);
        setClipReady(false);
        setClipDuration(0);
        audioPlayPendingRef.current = false;
        clipAudioRef.current?.load();
    };

    return (
        <aside
            ref={asideRef}
            aria-label="Beatmap preview player"
            data-gameplay-status={gameplayStatus}
            data-timeline-mode={timelineModeRef.current}
            data-preview-time={Math.round(previewTime)}
            data-current-time={Math.round(timestamp)}
            data-audio-window-end={Math.round(audioWindowEnd)}
            className={cn(
                "fixed z-40 flex flex-col overflow-hidden bg-tertiary-100 shadow-xl dark:bg-tertiary-900",
                isExpanded
                    ? "bottom-0 left-0 right-0 top-[var(--topbar-height,5.5rem)] w-auto max-w-none sm:top-[var(--topbar-height,7rem)] md:left-64"
                    : "bottom-0 right-0 w-full sm:m-4 sm:w-[var(--player-width,40rem)] sm:max-w-[calc(100%-2rem)] sm:rounded-xl md:max-w-[calc(100%-20rem)]",
            )}
            style={size ? {
                "--player-width": `${size.width}px`,
                "--player-height": `${size.height}px`,
            } as React.CSSProperties : undefined}
        >
            {!isExpanded && (
                <PreviewPlayerResizeHandles
                    asideRef={asideRef}
                    viewportRef={canvasViewportRef}
                    onDrag={setDraggedSize}
                    onCommit={(nextSize) => {
                        updatePreferences({playerSize: nextSize});
                        setDraggedSize(null);
                    }}
                />
            )}

            <audio
                ref={clipAudioRef}
                key={selectedBeatmapsetKey}
                src={selection.previewUrl}
                preload="auto"
                onLoadedMetadata={() => {
                    const audio = clipAudioRef.current;

                    if (audio) {
                        audio.volume = volume;

                        if (Number.isFinite(audio.duration)) {
                            setClipDuration(audio.duration * 1000);
                        }
                    }
                }}
                onCanPlay={() => {
                    setClipReady(true);
                    setClipError(null);
                }}
                onError={() => {
                    setClipReady(false);
                    setClipDuration(0);
                    setClipError("The audio preview could not be loaded.");

                    if (timelineModeRef.current === "audio") {
                        timelineModeRef.current = "pending";
                        stop();
                        setTimestamp(0);
                        setTotalLength(0);
                    }
                }}
                onEnded={() => {
                    audioPlayPendingRef.current = false;
                }}
            />

            {fullAudioUrl && (
                <audio
                    ref={fullAudioRef}
                    key={fullAudioUrl}
                    src={fullAudioUrl}
                    preload="auto"
                    onCanPlay={() => {
                        const audio = fullAudioRef.current;

                        // Every seek fires this again; the first one is enough.
                        if (audio && Number.isFinite(audio.duration) && loadedFullAudio?.url !== fullAudioUrl) {
                            setLoadedFullAudio({url: fullAudioUrl, duration: audio.duration * 1000});
                        }
                    }}
                    // A song that cannot be played leaves the clip in charge.
                    onError={fallbackToClip}
                    onEnded={() => {
                        audioPlayPendingRef.current = false;
                    }}
                />
            )}

            <div
                ref={canvasViewportRef}
                className={cn(
                    "relative overflow-hidden bg-tertiary-800 dark:bg-tertiary-900",
                    isExpanded ? "min-h-0 flex-1" : "aspect-4/3 shrink-0",
                    size && "sm:aspect-auto sm:h-[var(--player-height)] sm:max-h-[calc(100dvh-7rem)]",
                )}
            >
                {selection.coverUrl && (
                    <div
                        aria-hidden="true"
                        className="absolute bg-cover bg-center"
                        style={{
                            inset: blurRadiusPx > 0 ? `-${blurRadiusPx * 2}px` : 0,
                            backgroundImage: `url(${selection.coverUrl})`,
                            filter: blurRadiusPx > 0 ? `blur(${blurRadiusPx}px)` : undefined,
                        }}
                    />
                )}

                {backgroundDim > 0 && (
                    <div aria-hidden="true" className="absolute inset-0 bg-black" style={{opacity: backgroundDim}}/>
                )}

                <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
                    <canvas
                        ref={canvasRef}
                        role="img"
                        aria-label={`Gameplay preview for ${displayTitle}`}
                        aria-hidden={gameplayStatus !== "ready"}
                        className={cn(
                            "shrink-0 transition-opacity",
                            gameplayStatus === "ready" ? "opacity-100" : "opacity-0",
                        )}
                        style={{
                            height: canvasSize.height,
                            width: canvasSize.width,
                        }}
                    />
                </div>

                {gameplayStatus !== "ready" && (
                    <div
                        aria-live="polite"
                        className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/60 px-8 text-center text-white"
                    >
                        {gameplayStatus === "loading" && (
                            <>
                                <div
                                    className="size-8 rounded-full border-2 border-white/30 border-t-white animate-spin"/>
                                <span className="text-sm">Loading beatmap preview…</span>
                            </>
                        )}

                        {gameplayStatus === "unsupported" && (
                            <>
                                <MdMusicNote className="size-9"/>
                                <span className="font-semibold">Audio preview</span>
                                <span className="text-sm text-white/75">
                                    Beatmap rendering currently supports only osu!standard maps.
                                </span>
                            </>
                        )}

                        {gameplayStatus === "restricted" && (
                            <>
                                <MdLockOutline className="size-9"/>
                                <span className="font-semibold">Sign in for beatmap preview</span>
                                <span className="text-sm text-white/75">
                                    Visual beatmap previews are available to logged-in users. Audio remains available.
                                </span>
                            </>
                        )}

                        {gameplayStatus === "error" && (
                            <>
                                <MdErrorOutline className="size-9"/>
                                <span className="font-semibold">
                                    {audioError ? "Preview unavailable" : "Audio preview is still available"}
                                </span>
                                <span className="text-sm text-white/75">{gameplayError}</span>
                                <button
                                    type="button"
                                    onClick={retryPreview}
                                    className="mt-1 flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-sm hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                                >
                                    <MdRefresh className="size-4"/>
                                    Retry
                                </button>
                            </>
                        )}
                    </div>
                )}

                <div
                    className="absolute inset-x-0 top-0 z-20 flex py-3 items-center justify-between gap-3 bg-linear-to-b from-black/80 to-transparent px-3 text-white">
                    <div className="min-w-0 flex-1 drop-shadow-md">
                        <div className="flex min-w-0 items-baseline gap-1 text-lg font-bold">
                            <ArtistLabel artist={displayArtist} trackId={selection.trackId} className="max-w-[50%] shrink-0"/>
                            <span className="shrink-0">-</span>
                            <span className="truncate">{displayTitle}</span>
                        </div>
                        <div className="flex min-w-0 items-center gap-1">
                            <span className="shrink-0">Mapped by</span>
                            {selection.mapperAvatarUrl && (
                                <span
                                    role="img"
                                    aria-label={`${selection.mapperName}'s avatar`}
                                    className="size-6 shrink-0 rounded-full bg-cover bg-center"
                                    style={{backgroundImage: `url(${selection.mapperAvatarUrl})`}}
                                />
                            )}
                            {selection.mapperUserId ? (
                                <Link
                                    href={getUserProfilePath(selection.mapperUserId)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="truncate font-bold hover:underline"
                                >
                                    {selection.mapperName}
                                </Link>
                            ) : (
                                <span className="truncate font-bold">{selection.mapperName}</span>
                            )}
                        </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                        <button
                            type="button"
                            aria-label={isExpanded ? "Restore preview size" : "Expand preview"}
                            aria-pressed={isExpanded}
                            onClick={() => setIsExpanded((expanded) => !expanded)}
                            className={cn(
                                "shrink-0 rounded-full p-1 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500",
                                !isExpanded && "hidden sm:block",
                            )}
                        >
                            {isExpanded
                                ? <MdFullscreenExit className="size-6"/>
                                : <MdFullscreen className="size-6"/>
                            }
                        </button>
                        <PreviewPlayerDifficultySelect
                            difficulties={selectableDifficulties}
                            selected={selectedDifficulty}
                            disabled={difficultiesLoading || selectableDifficulties.length < 2}
                            onSelect={selectDifficulty}
                        />
                        <button
                            type="button"
                            aria-label="Close preview"
                            onClick={() => {
                                setIsExpanded(false);
                                clearBeatmap();
                            }}
                            className="shrink-0 rounded-full p-1 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                        >
                            <MdClose className="size-6"/>
                        </button>
                    </div>

                    {selection.mode === "osu" && (gameplayStatus === "ready" || gameplayStatus === "loading") && (
                        <ModToggles tone="overlay" className="absolute right-3 top-full"/>
                    )}
                </div>

                {gameplayStatus === "ready" && gameplayNotice && (
                    <div
                        className="absolute inset-x-0 bottom-2 mx-auto flex w-fit max-w-[calc(100%-1rem)] items-center gap-1.5 rounded-lg bg-black/65 px-2.5 py-1.5 text-center text-xs text-white/85">
                        <MdHistory className="size-4 shrink-0"/>
                        <span>{gameplayNotice}</span>
                    </div>
                )}

                {gameplayStatus === "ready" && (fullAudioPreparing || waitingForFullAudio) && (
                    <div
                        role="status"
                        className={cn(
                            "absolute inset-x-0 mx-auto flex w-fit max-w-[calc(100%-1rem)] items-center gap-1.5 rounded-lg bg-black/65 px-2.5 py-1.5 text-center text-xs text-white/85",
                            gameplayNotice ? "bottom-11" : "bottom-2",
                        )}
                    >
                        <MdLibraryMusic className="size-4 shrink-0"/>
                        <span>{fullAudioPreparing ? "Preparing full audio…" : "Loading full audio…"}</span>
                    </div>
                )}
            </div>

            {audioError && !waitingForFullAudio && (
                <div
                    role="alert"
                    className="flex items-center justify-between gap-3 bg-red-100 px-4 py-2 text-sm text-red-800 dark:bg-red-950 dark:text-red-200"
                >
                    <span>{audioError}</span>
                    <button type="button" onClick={retryAudio} className="flex shrink-0 items-center gap-1 rounded font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
                        <MdRefresh className="size-4"/>
                        Retry audio
                    </button>
                </div>
            )}

            <div className="flex flex-wrap min-w-0 items-center gap-3 p-4 pr-6 sm:flex-nowrap sm:gap-4">
                <PreviewPlayerControls
                    disabled={controlsDisabled}
                    startTime={timelineStart}
                    audioStartTime={audioWindowStart}
                    audioEndTime={audioWindowEnd}
                    onPlay={playTimeline}
                    onPause={pauseTimeline}
                />
                <PreviewPlayerVolume disabled={Boolean(audioError && !waitingForFullAudio)}/>
                <PreviewPlayerSettings onOpenSettings={() => setIsExpanded(false)}/>
            </div>
        </aside>
    );
};

export default PreviewPlayer;
