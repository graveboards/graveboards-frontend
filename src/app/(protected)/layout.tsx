import React from 'react';
import {redirect} from "next/navigation";
import {verifySession} from "@/actions/session";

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
