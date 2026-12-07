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

/** Returns the position of whatever is playing, or `null` while nothing is. */
type ClockSource = () => number | null;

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
    const seekRevisionRef = useRef(0);
    const settledRevisionRef = useRef(0);
    const {playbackRate} = usePreferences();

    const setLoopRange = useCallback((range: LoopRange | null) => {
        loopRangeRef.current = range;
    }, []);

    const setClockSource = useCallback((source: ClockSource | null) => {
        clockSourceRef.current = source;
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
        _setTimestamp(normalizedTimestamp);
        markSeek();
    }, [markSeek]);

    const start = useCallback(() => {
        lastFrameTimeRef.current = null;
        setIsRunning(true);
    }, []);

    const stop = useCallback(() => {
        lastFrameTimeRef.current = null;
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
                const sourceTimestamp = settledRevisionRef.current === seekRevisionRef.current
                    ? clockSourceRef.current?.() ?? null
                    : null;
                const nextTimestamp = sourceTimestamp
                    ?? timestampRef.current + (frameTime - previousFrameTime) * playbackRate;
                const loop = loopRangeRef.current;
                const loops = loop !== null && timestampRef.current < loop.end && nextTimestamp >= loop.end;
                const boundedTimestamp = loops
                    ? loop.start
                    : totalLength > 0
                        ? Math.min(nextTimestamp, totalLength)
                        : nextTimestamp;

                timestampRef.current = boundedTimestamp;
                _setTimestamp(boundedTimestamp);

                if (loops) {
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
