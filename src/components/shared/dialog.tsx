"use client";

import React, {forwardRef, MouseEventHandler, useId} from 'react';
import {GoX} from "react-icons/go";

interface DialogProps {
    title: string;
    onClose: MouseEventHandler<HTMLButtonElement>;
    children?: React.ReactNode;
}

const Dialog = forwardRef<HTMLDialogElement, DialogProps>(({title, onClose, children}, ref) => {
    const titleId = useId();

    return (
        <dialog ref={ref} aria-labelledby={titleId} className="m-auto bg-white max-w-[100vw] max-h-screen h-screen w-screen sm:h-max sm:w-max overflow-y-scroll sm:overflow-visible overflow-x-hidden dark:bg-tertiary-900 text-black dark:text-white p-6 sm:rounded-xl">
            <div className="flex flex-col gap-2">
                <header className="flex items-center justify-between gap-2">
                    <h2 id={titleId} className="text-2xl font-medium">{title}</h2>
                    <button type="button" aria-label="Close" onClick={onClose}><GoX className="size-6" aria-hidden="true"/></button>
                </header>
                {children}
            </div>
        </dialog>
    );
});

Dialog.displayName = 'Dialog';

export default Dialog;
