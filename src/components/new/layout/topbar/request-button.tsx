"use client";

import React, {useState} from "react";
import {MdAdd} from "react-icons/md";
import {GoLock} from "react-icons/go";
import {Button} from "@/components/ui/button";
import RequestDialog from "@/components/new/layout/topbar/request-dialog";
import {useAuth} from "@/context/auth-context";

const RequestButton = () => {
    const {isAuthenticated} = useAuth();
    const [open, setOpen] = useState(false);

    return (
        <>
            {isAuthenticated ? (
                <Button
                    type="button"
                    onClick={() => setOpen(true)}
                    aria-label="Request a Map"
                    size="lg"
                    rounded="3xl"
                    className="shrink-0 xl:min-w-80 lg:min-w-64 min-w-12">
                    <MdAdd className="size-6" aria-hidden="true"/>
                    <span className="lg:block hidden">Request a Map</span>
                </Button>
            ) : (
                <Button
                    size="lg"
                    rounded="3xl"
                    className="shrink-0 xl:min-w-80 lg:min-w-64 min-w-12"
                    aria-label="Login to request"
                    disabled>
                    <GoLock className="size-6" aria-hidden="true"/>
                    <span className="lg:block hidden">Login to request</span>
                </Button>
            )}

            <RequestDialog open={open} onOpenChange={setOpen}/>
        </>
    );
};

export default RequestButton;

