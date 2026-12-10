"use client";

import React, {
    createContext,
    ReactNode,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import {usePreferences} from "@/lib/preferences";

/**
 * A reading from the active playback source.
 * `advancing` is false while the source is held in place (such as during an audio handover), so
 * the clock stays parked instead of extrapolating ahead.
 */
interface ClockReading {
    timestamp: number;
    advancing: boolean;
    /** Active source end boundary in ms; extrapolation stays strictly below it until raw media reaches it. */
    end?: number;
}

/** Returns the position of whatever is playing, or `null` while nothing is. */
type ClockSource = () => ClockReading | null;

/** Time constant for easing interpolated frames back onto new audio readings. */
const CLOCK_EASING_MS = 120;
/**
 * Maximum wall-clock duration the clock may extrapolate past the last audio reading.
 * Bridges coarse browser `currentTime` steps (e.g. ~40 ms in Firefox) without running away if the
 * audio stalls or buffers.
 */
const MAX_EXTRAPOLATION_MS = 120;
/** Differences larger than this snap straight to the audio reading (e.g. after returning from a background tab). */
const CLOCK_SNAP_THRESHOLD_MS = 250;

interface ClockAnchor {
    sourceTimestamp: number;
    frameTime: number;
}

interface TimeContextProps {
    timestamp: number;
    setTimestamp: (timestamp: number) => void;
    totalLength: number;
    setTotalLength: (length: number) => void;
    isRunning: boolean;
    start: () => void;
    stop: () => void;
    reset: () => void;
    /** Natural playback jumps back to `start` on reaching `end`; seeking past it does not. */
    setLoopRange: (range: LoopRange | null) => void;
    /**
     * While the source reports a position the clock follows it instead of counting frames, so the
     * timeline cannot drift away from the audio.
     */
    setClockSource: (source: ClockSource | null) => void;
    /** Changes on every jump: a seek, a reset or a loop. */
    seekRevision: number;
    /** The source is ignored after a jump until its owner has moved it to the new position. */
    settleSeek: (revision: number) => void;
}

interface LoopRange {
    start: number;
    end: number;
}

const TimeContext = createContext<TimeContextProps | undefined>(undefined);

export const TimeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [timestamp, _setTimestamp] = useState<number>(0);
    const [totalLength, setTotalLength] = useState<number>(0);
    const [isRunning, setIsRunning] = useState<boolean>(false);
    const [seekRevision, setSeekRevision] = useState(0);
    const timestampRef = useRef(0);
    const lastFrameTimeRef = useRef<number | null>(null);
    const loopRangeRef = useRef<LoopRange | null>(null);
    const clockSourceRef = useRef<ClockSource | null>(null);
    const clockAnchorRef = useRef<ClockAnchor | null>(null);
    const seekRevisionRef = useRef(0);
    const settledRevisionRef = useRef(0);
    const {playbackRate} = usePreferences();

    const setLoopRange = useCallback((range: LoopRange | null) => {
        loopRangeRef.current = range;
    }, []);

    const setClockSource = useCallback((source: ClockSource | null) => {
        clockSourceRef.current = source;
        clockAnchorRef.current = null;
    }, []);

    const markSeek = useCallback(() => {
        seekRevisionRef.current += 1;
        setSeekRevision(seekRevisionRef.current);
    }, []);

    const settleSeek = useCallback((revision: number) => {
        settledRevisionRef.current = revision;
    }, []);

    const setTimestamp = useCallback((newTimestamp: number) => {
        const normalizedTimestamp = Math.max(0, newTimestamp);

        timestampRef.current = normalizedTimestamp;
        lastFrameTimeRef.current = null;
        clockAnchorRef.current = null;
        _setTimestamp(normalizedTimestamp);
        markSeek();
    }, [markSeek]);

    const start = useCallback(() => {
        lastFrameTimeRef.current = null;
        clockAnchorRef.current = null;
        setIsRunning(true);
    }, []);

    const stop = useCallback(() => {
        lastFrameTimeRef.current = null;
        clockAnchorRef.current = null;
        setIsRunning(false);
    }, []);

    const reset = useCallback(() => {
        setIsRunning(false);
        setTimestamp(0);
    }, [setTimestamp]);

    useEffect(() => {
        if (!isRunning) {
            return;
        }

        let animationFrame: number;
        const updateTimestamp = (frameTime: number) => {
            const previousFrameTime = lastFrameTimeRef.current;
            lastFrameTimeRef.current = frameTime;

            if (previousFrameTime !== null) {
                const frameDeltaMs = Math.max(0, frameTime - previousFrameTime);
                const reading = settledRevisionRef.current === seekRevisionRef.current
                    ? clockSourceRef.current?.() ?? null
                    : null;
                const loop = loopRangeRef.current;
                let nextTimestamp: number;

                if (!reading) {
                    clockAnchorRef.current = null;
                    nextTimestamp = timestampRef.current + frameDeltaMs * playbackRate;
                } else if (!reading.advancing) {
                    clockAnchorRef.current = null;
                    nextTimestamp = Math.max(timestampRef.current, reading.timestamp);
                } else {
                    const anchor = clockAnchorRef.current;
                    const activeAnchor = anchor === null || reading.timestamp !== anchor.sourceTimestamp
                        ? {sourceTimestamp: reading.timestamp, frameTime}
                        : anchor;

                    clockAnchorRef.current = activeAnchor;

                    const elapsedSinceAnchor = Math.max(0, frameTime - activeAnchor.frameTime);
                    const estimatedSource = activeAnchor.sourceTimestamp
                        + Math.min(elapsedSinceAnchor, MAX_EXTRAPOLATION_MS) * playbackRate;
                    let maxExtrapolated = activeAnchor.sourceTimestamp + MAX_EXTRAPOLATION_MS * playbackRate;

                    for (const boundary of [reading.end, loop?.end, totalLength > 0 ? totalLength : undefined]) {
                        if (boundary !== undefined && reading.timestamp < boundary) {
                            maxExtrapolated = Math.min(maxExtrapolated, Math.max(reading.timestamp, boundary - 1));
                        }
                    }

                    const predicted = timestampRef.current + frameDeltaMs * playbackRate;
                    const drift = estimatedSource - predicted;
                    const smoothed = Math.abs(drift) > CLOCK_SNAP_THRESHOLD_MS && estimatedSource >= timestampRef.current
                        ? estimatedSource
                        : predicted + drift * (1 - Math.exp(-frameDeltaMs / CLOCK_EASING_MS));

                    // Never move backwards during continuous playback; ease onto the audio instead.
                    nextTimestamp = Math.max(timestampRef.current, Math.min(smoothed, maxExtrapolated));
                }

                const loops = loop !== null && timestampRef.current < loop.end && nextTimestamp >= loop.end;
                const boundedTimestamp = loops
                    ? loop.start
                    : totalLength > 0
                        ? Math.min(nextTimestamp, totalLength)
                        : nextTimestamp;

                timestampRef.current = boundedTimestamp;
                _setTimestamp(boundedTimestamp);

                if (loops) {
                    clockAnchorRef.current = null;
                    markSeek();
                }

                if (!loops && totalLength > 0 && boundedTimestamp >= totalLength) {
                    setIsRunning(false);
                    return;
                }
            }

            animationFrame = requestAnimationFrame(updateTimestamp);
        };

        animationFrame = requestAnimationFrame(updateTimestamp);
        return () => {
            cancelAnimationFrame(animationFrame);
            lastFrameTimeRef.current = null;
            clockAnchorRef.current = null;
        };
    }, [isRunning, markSeek, playbackRate, totalLength]);

    const value = useMemo(() => ({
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
    }), [
        isRunning,
        reset,
        seekRevision,
        setClockSource,
        setLoopRange,
        setTimestamp,
        settleSeek,
        start,
        stop,
        timestamp,
        totalLength,
    ]);

    return (
        <TimeContext.Provider value={value}>
            {children}
        </TimeContext.Provider>
    );
};

export const useTime = (): TimeContextProps => {
    const context = useContext(TimeContext);
    if (!context) {
        throw new Error("useTime must be used within a TimeProvider");
    }
    return context;
};
