import type {Metadata} from "next";
import "@/app/globals.css";
import React, {Suspense} from "react";
import Sidebar from "@/components/new/layout/sidebar/sidebar";
import {AuthProvider} from "@/context/auth-context";
import {BeatmapPreviewProvider} from "@/context/preview-context";
import PreviewPlayer from "@/components/new/preview/preview-player";
import {Toaster} from "react-hot-toast";
import {SidebarProvider} from "@/context/layout/sidebar-context";
import {Nunito} from "next/font/google";
import AuthToast from "@/components/new/layout/auth-toast";
import {TimeProvider} from "@/context/time-context";
import {ThemeProvider} from "@/context/theme-context";
import {TooltipProvider} from "@/components/ui/tooltip";
import Topbar from "@/components/new/layout/topbar/topbar";
import {SearchProvider} from "@/context/search/search-context";

const DESCRIPTION = "Browse osu! beatmaps, preview them in the browser and send map requests to queues.";

// Read per request: APP_URL is set when the server starts, not when the image is built.
export const generateMetadata = (): Metadata => {
    const appUrl = process.env.APP_URL;

    return {
        metadataBase: appUrl ? new URL(appUrl) : undefined,
        title: {
            default: "Graveboards",
            template: "%s | Graveboards",
        },
        description: DESCRIPTION,
        applicationName: "Graveboards",
        // No og:title or og:description: link previews fall back to each page's own title and description.
        openGraph: {
            type: "website",
            siteName: "Graveboards",
            locale: "en",
        },
        twitter: {
            card: "summary",
        },
    };
};

const nunito = Nunito({subsets: ['latin']});

const themeScript = `
    try {
        const theme = localStorage.getItem("graveboards-theme");
        const dark = theme === "dark" || (theme !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
        document.documentElement.classList.toggle("dark", dark);
        document.documentElement.style.colorScheme = dark ? "dark" : "light";
    } catch {}
`;

const RootLayout = ({
                        children
                    }: Readonly<{
    children: React.ReactNode;
}>) => (
    <html
        lang="en"
        data-scroll-behavior="smooth"
        className="scroll-smooth scroll-pt-[calc(var(--topbar-height,5.5rem)+var(--page-tabs-height,0px))] scroll-pb-[var(--player-dock-bottom,0px)] motion-reduce:scroll-auto"
        suppressHydrationWarning
    >
    <head>
        <script dangerouslySetInnerHTML={{__html: themeScript}}/>
    </head>
    <body className={`bg-white dark:bg-black text-black dark:text-white antialiased ${nunito.className}`}>
    <ThemeProvider>
        <TooltipProvider>
            <Toaster
                position="bottom-center"
                containerStyle={{
                    bottom: "calc(var(--player-dock-bottom, 0px) + 1rem)",
                    right: "calc(var(--player-dock-right, 0px) + 1rem)",
                }}
            />
            <Suspense fallback={null}>
                <AuthToast/>
            </Suspense>
            <AuthProvider>
                <TimeProvider>
                    <BeatmapPreviewProvider>
                        <SidebarProvider>
                            <div className="flex">
                                <Sidebar/>
                                <div className="min-w-0 flex-1">
                                    <SearchProvider>
                                        <Topbar/>
                                        {/* The docked preview player reserves its space here; sticky page tabs cancel the right padding.
                                            Page-level breakpoints query the container inside, so a right dock narrows them too: 30rem
                                            stands in for `sm`, the page's width at that viewport once the sidebar is beside it, and 45rem
                                            joins `lg`, just under the page's width where `lg` starts. The container is its own element because Firefox only re-evaluates the queries when
                                            the container's outer size changes, not its padding. */}
                                        <div data-player-dock-space className="pr-[var(--player-dock-right,0px)] pb-[var(--player-dock-bottom,0px)]">
                                            <main className="@container/page">
                                                {children}
                                            </main>
                                        </div>
                                    </SearchProvider>
                                </div>
                            </div>
                        </SidebarProvider>
                        <PreviewPlayer/>
                    </BeatmapPreviewProvider>
                </TimeProvider>
            </AuthProvider>
        </TooltipProvider>
    </ThemeProvider>
    </body>
    </html>
);

export default RootLayout;
