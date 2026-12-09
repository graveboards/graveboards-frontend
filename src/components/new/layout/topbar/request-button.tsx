"use client";

import React from "react";
import {MdAdd} from "react-icons/md";
import {GoLock} from "react-icons/go";
import {Button} from "@/components/ui/button";
import {useDialog} from "@/hooks/use-dialog";
import RequestDialog from "@/components/new/layout/topbar/request-dialog";
import {useAuth} from "@/context/auth-context";

const RequestButton = () => {
    const {isAuthenticated} = useAuth();
    const {ref, onOpen, onClose} = useDialog();

    return (
        <>
            {isAuthenticated ? (
                <Button
                    type="button"
                    onClick={onOpen}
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

            <RequestDialog ref={ref} onClose={onClose}/>
        </>
    );
};

export default RequestButton;

