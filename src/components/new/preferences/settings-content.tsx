"use client";

import Image from "next/image";
import Link from "next/link";
import {useId, type ReactNode} from "react";
import {
    MdCalendarToday, MdComputer, MdDarkMode, MdGridView, MdHistory, MdLightMode, MdLogout, MdOpenInNew,
    MdOutlineViewAgenda, MdPerson, MdTextFields, MdTranslate, MdWebAsset,
} from "react-icons/md";
import SidebarLoginButton from "@/components/new/layout/sidebar/sidebar-login-button";
import PlayerPreferenceFields from "@/components/new/preferences/player-preference-fields";
import {ChoicePreference, SliderPreference} from "@/components/new/preferences/preference-controls";
import {Button} from "@/components/ui/button";
import {useAuth} from "@/context/auth-context";
import {useBeatmapPreview} from "@/context/preview-context";
import {useTheme} from "@/context/theme-context";
import {useMetadataFormat} from "@/hooks/use-metadata-format";
import {resetPreferences, updatePreferences, usePreferences} from "@/lib/preferences";
import {getUserProfilePath} from "@/utils/beatmap-utils";

const DEFAULT_VOLUME = 0.5;

const EXAMPLE = {
    title: "Yoru ni Kakeru",
    title_unicode: "夜に駆ける",
    artist: "YOASOBI",
    artist_unicode: "YOASOBI",
    updatedAt: "2024-03-14T00:00:00Z",
};

const Section = ({title, description, children}: {title: string; description?: string; children: ReactNode}) => {
    const id = useId();

    return (
        <section aria-labelledby={id} className="rounded-xl bg-tertiary-50 p-4 @min-[30rem]/page:p-5 dark:bg-tertiary-900">
            <h2 id={id} className="text-lg font-bold">{title}</h2>
            {description && <p className="text-sm text-tertiary-600 dark:text-tertiary-400">{description}</p>}
            <div className="mt-2">{children}</div>
        </section>
    );
};

const AccountSection = () => {
    const {user, isAuthenticated, isLoading, logout} = useAuth();
    const profile = user?.profile;

    return (
        <Section title="Account">
            {isAuthenticated ? (
                <div className="flex flex-wrap items-center gap-3 py-2">
                    <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-tertiary-200 dark:bg-tertiary-800">
                        {profile?.avatar_url
                            ? <Image src={profile.avatar_url} alt="" width={56} height={56} className="size-full object-cover"/>
                            : <MdPerson className="size-7"/>}
                    </div>
                    <div className="min-w-36 flex-1">
                        <div className="truncate font-bold">{profile?.username ?? "Signed in"}</div>
                        <Link
                            href={getUserProfilePath(profile?.user_id ?? user?.id)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 whitespace-nowrap text-sm font-semibold text-primary-650 hover:underline dark:text-primary-300"
                        >
                            View osu! profile
                            <MdOpenInNew className="size-4" aria-hidden="true"/>
                        </Link>
                    </div>
                    <Button variant="tertiary-fill" rounded="lg" className="w-full @min-[30rem]/page:w-auto" onClick={logout}>
                        <MdLogout className="size-4"/>
                        Log Out
                    </Button>
                </div>
            ) : (
                <div className="flex flex-wrap items-center gap-3 py-2">
                    <p className="min-w-40 flex-1 text-sm">
                        {isLoading ? "Checking your session…" : "Sign in with osu! to submit requests and see beatmap previews."}
                    </p>
                    <div className="w-36">
                        <SidebarLoginButton/>
                    </div>
                </div>
            )}
        </Section>
    );
};

const MetadataExample = () => {
    const format = useMetadataFormat();

    return (
        <div className="mt-2 rounded-lg border border-tertiary-200 bg-white p-3 dark:border-tertiary-700 dark:bg-tertiary-950">
            <div className="text-xs font-bold uppercase tracking-wide text-tertiary-500 dark:text-tertiary-400">Example</div>
            <div className="font-bold">{format.title(EXAMPLE)}</div>
            <div className="text-sm font-semibold">{format.artist(EXAMPLE)}</div>
            <div className="text-xs text-tertiary-600 dark:text-tertiary-400">
                Updated {format.date(EXAMPLE.updatedAt)}
            </div>
        </div>
    );
};

const SettingsContent = () => {
    const preferences = usePreferences();
    const {theme, setTheme} = useTheme();
    const {volume, setVolume} = useBeatmapPreview();
    const resetAll = () => {
        resetPreferences();
        setTheme("system");
        setVolume(DEFAULT_VOLUME);
    };

    return (
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
            <header>
                <h1 className="text-2xl font-semibold">Settings</h1>
                <p className="text-sm text-tertiary-600 dark:text-tertiary-400">
                    Preferences apply right away and are saved in this browser.
                </p>
            </header>

            <AccountSection/>

            <Section title="Appearance">
                <ChoicePreference
                    label="Theme"
                    value={theme}
                    options={[
                        {value: "light", label: "Light", icon: MdLightMode},
                        {value: "dark", label: "Dark", icon: MdDarkMode},
                        {value: "system", label: "Auto", icon: MdComputer},
                    ]}
                    onChange={setTheme}
                />
                <ChoicePreference
                    label="List layout"
                    description="Page default keeps each page's own layout."
                    value={preferences.listLayout}
                    options={[
                        {value: "page", label: "Page default", icon: MdWebAsset},
                        {value: "grid", label: "Grid", icon: MdGridView},
                        {value: "list", label: "List", icon: MdOutlineViewAgenda},
                    ]}
                    onChange={(listLayout) => updatePreferences({listLayout})}
                />
            </Section>

            <Section title="Metadata display" description="How beatmap details are written across the site.">
                <ChoicePreference
                    label="Titles and artists"
                    description="Original uses the song's own language and script."
                    value={preferences.metadataLanguage}
                    options={[
                        {value: "romanised", label: "Romanised", icon: MdTextFields},
                        {value: "original", label: "Original", icon: MdTranslate},
                    ]}
                    onChange={(metadataLanguage) => updatePreferences({metadataLanguage})}
                />
                <ChoicePreference
                    label="Dates"
                    value={preferences.dateStyle}
                    options={[
                        {value: "absolute", label: "Calendar", icon: MdCalendarToday},
                        {value: "relative", label: "Relative", icon: MdHistory},
                    ]}
                    onChange={(dateStyle) => updatePreferences({dateStyle})}
                />
                <MetadataExample/>
            </Section>

            <Section title="Preview player" description="On wider screens, drag the top or left edge to resize the player freely. Drag past the page container edge to dock it (top for a right column, left for a bottom strip, or both for fullscreen).">
                <SliderPreference label="Volume" value={volume} max={1} step={0.01} onChange={setVolume}/>
                <PlayerPreferenceFields showMods/>
                {(preferences.playerSize || preferences.playerDock) && (
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                        <Button variant="tertiary-fill" rounded="lg" onClick={() => updatePreferences({playerSize: null, playerDock: null})}>
                            Reset player layout
                        </Button>
                        <span className="text-xs text-tertiary-600 dark:text-tertiary-400">
                            {preferences.playerDock
                                ? `Docked ${preferences.playerDock.edge} · ${preferences.playerDock.size}px`
                                : preferences.playerSize
                                    ? `Custom size · ${preferences.playerSize.width}×${preferences.playerSize.height}`
                                    : null}
                        </span>
                    </div>
                )}
            </Section>

            <div className="flex justify-end">
                <Button variant="destructive-clear" rounded="lg" onClick={resetAll}>
                    Reset all preferences
                </Button>
            </div>
        </div>
    );
};

export default SettingsContent;
