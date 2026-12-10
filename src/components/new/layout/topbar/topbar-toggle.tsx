"use client";

import type {FC} from "react";
import {useSidebar} from "@/context/layout/sidebar-context";
import {Button} from "@/components/ui/button";
import {FiMenu} from "react-icons/fi";

const TopbarToggle: FC = () => {
    const {open, toggleOpen} = useSidebar();

    return (
        <Button
            type="button"
            onClick={toggleOpen}
            aria-label="Open navigation"
            aria-expanded={open}
            aria-controls="sidebar"
            rounded="full"
            variant="clear"
            size="lg"
            className="md:hidden px-6">
            <FiMenu className="size-6" aria-hidden="true"/>
        </Button>
    );
}

export default TopbarToggle;