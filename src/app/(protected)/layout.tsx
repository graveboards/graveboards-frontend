import React from 'react';
import type {Metadata} from "next";
import {redirect} from "next/navigation";
import {verifySession} from "@/actions/session";

// Signed-in pages: crawlers are sent to /home, and nothing here belongs in search results.
export const metadata: Metadata = {
    robots: {index: false, follow: false},
};

const Layout = async ({children}: {children: React.ReactNode}) => {
    const session = await verifySession();

    if (!session?.userId) {
        redirect("/home");
    }

    return (
        <>
            {children}
        </>
    );
};

export default Layout;
