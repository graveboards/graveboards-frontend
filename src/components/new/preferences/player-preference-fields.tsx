"use client";

import {useId} from "react";
import {MdAdjust, MdAdsClick, MdGesture, MdLibraryMusic, MdMoreHoriz, MdPlayArrow, MdRepeat} from "react-icons/md";
import ModToggles from "@/components/new/mods/mod-toggles";
import {ChoicePreference, PreferenceRow, SliderPreference, SwitchPreference} from "@/components/new/preferences/preference-controls";
import {
    MAX_BACKGROUND_BLUR,
    MAX_BACKGROUND_DIM,
    MAX_PLAYBACK_RATE,
    MIN_PLAYBACK_RATE,
    PLAYBACK_RATE_STEP,
    normalizePlaybackRate,
    updatePreferences,
    usePreferences,
} from "@/lib/preferences";
import {useAuth} from "@/context/auth-context";

const Heading = ({children}: {children: string}) => (
    <h3 className="pt-3 text-xs font-bold uppercase tracking-wide text-tertiary-500 first:pt-0 dark:text-tertiary-400">
        {children}
    </h3>
);

/**
 * Preview player settings, shared by the in-player menu and the settings page.
 * The player has its own mod icons, so only the page asks for them here.
 */
const PlayerPreferenceFields = ({showMods = false}: {showMods?: boolean}) => {
    const preferences = usePreferences();
    const modsLabelId = useId();
    const {isAuthenticated} = useAuth();

    return (
        <div className="flex min-w-0 flex-col">
            <Heading>Playback</Heading>
            <SliderPreference
                label="Speed"
                value={preferences.playbackRate}
                min={MIN_PLAYBACK_RATE}
                max={MAX_PLAYBACK_RATE}
                step={PLAYBACK_RATE_STEP}
                formatValue={(rate) => `${rate.toFixed(2)}×`}
                onChange={(playbackRate) => updatePreferences({playbackRate: normalizePlaybackRate(playbackRate)})}
            />
            <SwitchPreference
                icon={MdPlayArrow}
                label="Start automatically"
                description="Play as soon as a preview opens."
                checked={preferences.autoStart}
                onChange={(autoStart) => updatePreferences({autoStart})}
            />
            <SwitchPreference
                icon={MdRepeat}
                label="Loop audio section"
                description="Repeat the part of the map that has audio."
                checked={preferences.loopPreview}
                onChange={(loopPreview) => updatePreferences({loopPreview})}
            />

            <SwitchPreference
                icon={MdLibraryMusic}
                label="Fetch full audio"
                description={isAuthenticated
                    ? "Load the full song audio instead of only the short preview clip."
                    : "Sign in to load the full song audio instead of only the short preview clip."}
                checked={isAuthenticated && preferences.fullAudio}
                disabled={!isAuthenticated}
                onChange={(fullAudio) => updatePreferences({fullAudio})}
            />
            <ChoicePreference
                stacked
                label="Full audio loading"
                description="Start on the preview clip and sync once ready, or wait until the full audio loads."
                value={preferences.fullAudioMode}
                disabled={!isAuthenticated || !preferences.fullAudio}
                options={[
                    {value: "sync", label: "Sync from clip"},
                    {value: "wait", label: "Wait to load"},
                ]}
                onChange={(fullAudioMode) => updatePreferences({fullAudioMode})}
            />

            <Heading>Gameplay</Heading>
            <SwitchPreference
                icon={MdAdsClick}
                label="Autoplay cursor"
                checked={preferences.autoplayCursor}
                onChange={(autoplayCursor) => updatePreferences({autoplayCursor})}
            />
            <SwitchPreference
                icon={MdGesture}
                label="Cursor trail"
                checked={preferences.cursorTrail}
                disabled={!preferences.autoplayCursor}
                onChange={(cursorTrail) => updatePreferences({cursorTrail})}
            />
            <SwitchPreference
                icon={MdMoreHoriz}
                label="Follow points"
                checked={preferences.followPoints}
                onChange={(followPoints) => updatePreferences({followPoints})}
            />
            <SwitchPreference
                icon={MdAdjust}
                label="Approach circles"
                checked={preferences.approachCircles}
                onChange={(approachCircles) => updatePreferences({approachCircles})}
            />
            {showMods && (
                <PreferenceRow label="Mods" labelId={modsLabelId}>
                    <ModToggles tone="surface" labelledBy={modsLabelId}/>
                </PreferenceRow>
            )}

            <Heading>Background</Heading>
            <SliderPreference
                label="Dim"
                value={preferences.backgroundDim}
                max={MAX_BACKGROUND_DIM}
                step={0.05}
                onChange={(backgroundDim) => updatePreferences({backgroundDim})}
            />
            <SliderPreference
                label="Blur"
                value={preferences.backgroundBlur}
                max={MAX_BACKGROUND_BLUR}
                step={0.05}
                onChange={(backgroundBlur) => updatePreferences({backgroundBlur})}
            />
        </div>
    );
};

export default PlayerPreferenceFields;
