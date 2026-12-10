"use client";

import {useAuth} from "@/context/auth-context";
import {useBeatmapPreview} from "@/context/preview-context";
import Image from "next/image";
import {Popover} from "radix-ui";
import * as Slider from "@radix-ui/react-slider";
import {MdComputer, MdDarkMode, MdLightMode, MdLogout, MdPerson, MdSettings, MdVolumeUp} from "react-icons/md";
import Link from "next/link";
import {useTheme, type Theme} from "@/context/theme-context";
import {cn} from "@/lib/utils";

const themeOptions = [
    {label: "Light", value: "light", icon: MdLightMode},
    {label: "Dark", value: "dark", icon: MdDarkMode},
    {label: "Auto", value: "system", icon: MdComputer},
] satisfies Array<{label: string; value: Theme; icon: typeof MdLightMode}>;

const ProfileButton = () => {
    const {logout, user} = useAuth();
    const {setVolume, volume} = useBeatmapPreview();
    const {setTheme, theme} = useTheme();
    const avatarUrl = user?.profile?.avatar_url;
    const username = user?.profile?.username;
    const volumePercentage = Math.round(volume * 100);

    return (
        <Popover.Root>
            <Popover.Trigger asChild>
                <button
                    type="button"
                    aria-label={username ? `Open profile menu for ${username}` : "Open profile menu"}
                    title="Profile Options"
                    className="h-14 w-14 items-center gap-2 rounded-full shrink-0 hidden sm:flex justify-center transition-all duration-300 ease-in-out overflow-hidden bg-tertiary-200 text-tertiary-600 hover:ring-2 hover:ring-tertiary-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:bg-tertiary-800 dark:text-tertiary-300 dark:hover:ring-tertiary-700"
                >
                    {avatarUrl ? (
                        <Image
                            src={avatarUrl}
                            alt=""
                            width={56}
                            height={56}
                            className="size-full object-cover"
                        />
                    ) : (
                        <MdPerson className="size-7"/>
                    )}
                </button>
            </Popover.Trigger>

            <Popover.Portal>
                <Popover.Content
                    aria-label="Profile options"
                    align="end"
                    sideOffset={16}
                    collisionPadding={16}
                    className="z-70 w-56 max-w-[calc(100vw-2rem)] overflow-hidden rounded-lg border border-tertiary-200 bg-white text-tertiary-700 shadow-xl outline-none dark:border-tertiary-700 dark:bg-tertiary-850 dark:text-tertiary-300"
                >
                    <section className="border-b border-tertiary-200 p-3 dark:border-tertiary-700">
                        <h2 className="mb-1.5 font-semibold tracking-wide text-tertiary-600 dark:text-tertiary-300">
                            General
                        </h2>
                        <Popover.Close asChild>
                            <Link
                                href="/settings"
                                // Popover.Close would otherwise add type="button" to the link.
                                type={undefined}
                                className="flex w-full items-center gap-1.5 rounded-lg p-1.5 text-left text-sm transition-colors hover:bg-tertiary-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:hover:bg-tertiary-700"
                            >
                                <MdSettings className="size-4 shrink-0" aria-hidden="true"/>
                                Settings
                            </Link>
                        </Popover.Close>
                        <button
                            type="button"
                            onClick={logout}
                            className="flex w-full items-center gap-1.5 rounded-lg p-1.5 text-left text-sm transition-colors hover:bg-tertiary-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:hover:bg-tertiary-700"
                        >
                            <MdLogout className="size-4 shrink-0"/>
                            Log Out
                        </button>
                    </section>

                    <section className="p-3">
                        <h2 className="mb-1.5 font-semibold tracking-wide text-tertiary-600 dark:text-tertiary-300">
                            Preferences
                        </h2>
                        <div className="mb-1 flex items-center gap-1.5 px-1 py-1 text-sm">
                            <MdLightMode className="size-4 shrink-0"/>
                            Appearance
                        </div>
                        <div
                            aria-label="Appearance"
                            className="mb-2 grid grid-cols-3 gap-1 rounded-lg bg-tertiary-100 p-1 dark:bg-tertiary-800"
                            role="group"
                        >
                            {themeOptions.map(({icon: Icon, label, value}) => (
                                <button
                                    aria-pressed={theme === value}
                                    className={cn(
                                        "flex h-8 items-center justify-center gap-1 rounded-md px-1 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500",
                                        theme === value
                                            ? "bg-white text-primary-500 shadow-sm dark:bg-tertiary-750 dark:text-primary-300"
                                            : "text-tertiary-600 hover:bg-white/70 dark:text-tertiary-300 dark:hover:bg-tertiary-700/70",
                                    )}
                                    key={value}
                                    onClick={() => setTheme(value)}
                                    type="button"
                                >
                                    <Icon className="size-3.5 shrink-0"/>
                                    {label}
                                </button>
                            ))}
                        </div>
                        <div className="flex items-center gap-1.5 px-1 py-1 text-sm">
                            <MdVolumeUp className="size-4 shrink-0"/>
                            Preview Volume
                        </div>
                        <div className="flex items-center gap-2 py-1 text-sm">
                            <output
                                htmlFor="profile-preview-volume"
                                className="w-10 shrink-0 text-center tabular-nums"
                            >
                                {volumePercentage}%
                            </output>
                            <Slider.Root
                                id="profile-preview-volume"
                                min={0}
                                max={1}
                                step={0.01}
                                value={[volume]}
                                onValueChange={(values) => setVolume(values[0])}
                                className="relative flex h-6 min-w-0 grow touch-none select-none items-center"
                            >
                                <Slider.Track className="relative h-1 grow rounded-full bg-tertiary-300 dark:bg-tertiary-700">
                                    <Slider.Range className="absolute h-full rounded-full bg-primary-500"/>
                                </Slider.Track>
                                <Slider.Thumb
                                    aria-label="Preview volume"
                                    className="block size-4 rounded-full bg-primary-500 focus-visible:outline-2 focus-visible:outline-offset-2"
                                />
                            </Slider.Root>
                        </div>
                    </section>
                </Popover.Content>
            </Popover.Portal>
        </Popover.Root>
    );
}

export default ProfileButton;
