"use client";

import {createContext, useContext, useId, useRef, useState, type ComponentProps, type ReactNode} from "react";
import {DropdownMenu, Select as SelectPrimitive} from "radix-ui";
import {MdCheck, MdKeyboardArrowDown, MdKeyboardArrowUp} from "react-icons/md";
import {cn} from "@/lib/utils";

type ExpandableSelectProps = ComponentProps<typeof DropdownMenu.Root> & {
    expandableGroups: true;
    multiple?: false;
    value: string;
    onValueChange: (value: string) => void;
    disabled?: boolean;
};

type MultipleSelectProps = ComponentProps<typeof DropdownMenu.Root> & {
    multiple: true;
    expandableGroups?: boolean;
    value: readonly string[];
    onValueChange: (value: string[]) => void;
    disabled?: boolean;
};

type SelectProps = (ComponentProps<typeof SelectPrimitive.Root> & {expandableGroups?: false; multiple?: false}) | ExpandableSelectProps | MultipleSelectProps;
type MenuSelectState = Pick<ExpandableSelectProps, "multiple" | "value" | "onValueChange" | "disabled">
    | Pick<MultipleSelectProps, "multiple" | "value" | "onValueChange" | "disabled">;

const MenuSelectContext = createContext<MenuSelectState | null>(null);

const triggerStyles = cn(
    "flex h-9 w-fit items-center justify-between gap-2 rounded-md border border-tertiary-300 bg-transparent px-3 py-2 text-sm whitespace-nowrap shadow-xs outline-none transition-colors duration-300 ease-in-out disabled:cursor-not-allowed data-[disabled]:opacity-50 dark:border-tertiary-700 [&_svg]:shrink-0",
    "[&:not([data-disabled]):hover:not(:active)]:bg-tertiary-100 dark:[&:not([data-disabled]):hover:not(:active)]:bg-tertiary-800",
    "[&:not([data-disabled]):active]:bg-tertiary-200 dark:[&:not([data-disabled]):active]:bg-tertiary-700",
    "focus-visible:border-primary-500 focus-visible:bg-tertiary-100 dark:focus-visible:border-primary-500 dark:focus-visible:bg-tertiary-800",
    "data-[state=open]:border-primary-500 data-[state=open]:bg-tertiary-100 dark:data-[state=open]:border-primary-500 dark:data-[state=open]:bg-tertiary-800",
);
const contentStyles = "relative z-70 overflow-x-hidden overflow-y-auto rounded-md border border-tertiary-200 bg-white text-tertiary-950 shadow-md dark:border-tertiary-700 dark:bg-tertiary-850 dark:text-white";
const itemStyles = cn(
    "relative flex w-full cursor-pointer select-none items-center gap-2 rounded-sm py-1.5 pr-8 pl-2 text-sm text-tertiary-600 outline-none transition-colors duration-300 ease-in-out data-[disabled]:pointer-events-none data-[disabled]:opacity-50 dark:text-tertiary-400",
    "data-highlighted:bg-tertiary-200 dark:data-highlighted:bg-tertiary-800",
    "data-[state=checked]:bg-tertiary-200 data-[state=checked]:text-black dark:data-[state=checked]:bg-tertiary-800 dark:data-[state=checked]:text-white",
    "[&:not([data-disabled]):active]:bg-tertiary-300 [&:not([data-disabled]):active]:text-black dark:[&:not([data-disabled]):active]:bg-tertiary-700 dark:[&:not([data-disabled]):active]:text-white",
);

function Select(props: SelectProps) {
    if (props.multiple || props.expandableGroups) {
        return <MenuSelect {...props}/>;
    }
    const {children, expandableGroups, multiple, ...rootProps} = props;
    return (
        <MenuSelectContext.Provider value={null}>
            <SelectPrimitive.Root data-slot="select" data-expandable-groups={expandableGroups} data-multiple={multiple} {...rootProps}>
                {children}
            </SelectPrimitive.Root>
        </MenuSelectContext.Provider>
    );
}

// Menus support interactive group headings, multiple selections, and actions alongside options.
function MenuSelect(props: ExpandableSelectProps | MultipleSelectProps) {
    const {children, open, defaultOpen, onOpenChange, dir, modal} = props;
    return (
        <MenuSelectContext.Provider value={props}>
            <DropdownMenu.Root open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange} dir={dir} modal={modal}>
                {children}
            </DropdownMenu.Root>
        </MenuSelectContext.Provider>
    );
}

function SelectValue({children, placeholder, ...props}: ComponentProps<typeof SelectPrimitive.Value>) {
    const menu = useContext(MenuSelectContext);
    const placeholderContent = <span className="text-tertiary-600 dark:text-tertiary-400">{placeholder}</span>;
    if (menu) {
        // Supply children for rich selected labels, including labels in collapsed groups.
        const value = menu.multiple ? menu.value.join(", ") : menu.value;
        return <span data-slot="select-value" {...props}>{children ?? (value || placeholderContent)}</span>;
    }
    return <SelectPrimitive.Value data-slot="select-value" placeholder={placeholderContent} {...props}>{children}</SelectPrimitive.Value>;
}

type SelectTriggerProps = ComponentProps<typeof SelectPrimitive.Trigger> & {
    chips?: ReactNode;
};

function SelectTrigger({className, children, chips, disabled, ...props}: SelectTriggerProps) {
    const menu = useContext(MenuSelectContext);
    const Trigger = menu ? DropdownMenu.Trigger : SelectPrimitive.Trigger;
    const isDisabled = menu?.disabled || disabled;

    if (chips !== undefined) {
        return (
            <div data-slot="select-chip-trigger" data-disabled={isDisabled || undefined}
                className={cn(
                    triggerStyles,
                    "group/select-trigger relative h-auto min-h-9 w-full min-w-0 py-1.5",
                    "has-[[data-slot=select-trigger]:focus-visible]:border-primary-500 has-[[data-slot=select-trigger]:focus-visible]:bg-tertiary-100 dark:has-[[data-slot=select-trigger]:focus-visible]:border-primary-500 dark:has-[[data-slot=select-trigger]:focus-visible]:bg-tertiary-800",
                    "has-[[data-state=open]]:border-primary-500 has-[[data-state=open]]:bg-tertiary-100 dark:has-[[data-state=open]]:border-primary-500 dark:has-[[data-state=open]]:bg-tertiary-800",
                    className,
                )}>
                {/* The full-size button anchors the popup; chip buttons remain its siblings. */}
                <Trigger data-slot="select-trigger" disabled={isDisabled} aria-label="Choose options"
                    className="absolute inset-0 size-full rounded-md outline-none disabled:cursor-not-allowed" {...props}/>
                {/* Chips use the available width instead of widening content-sized parents. */}
                <fieldset disabled={isDisabled} className="pointer-events-none relative min-w-0 flex-1 border-0 p-0 [contain:inline-size] [&_button]:pointer-events-auto">
                    {chips ?? children}
                </fieldset>
                <MdKeyboardArrowDown className="pointer-events-none relative size-4 opacity-50 transition-transform group-has-[[data-state=open]]/select-trigger:rotate-180 motion-reduce:transition-none" aria-hidden="true"/>
            </div>
        );
    }

    return (
        <Trigger data-slot="select-trigger" disabled={isDisabled} className={cn(triggerStyles, "group/select-trigger", className)} {...props}>
            {children}
            <MdKeyboardArrowDown className="size-4 opacity-50 transition-transform group-data-[state=open]/select-trigger:rotate-180 motion-reduce:transition-none" aria-hidden="true"/>
        </Trigger>
    );
}

type SelectContentProps = ComponentProps<typeof SelectPrimitive.Content> & {
    container?: ComponentProps<typeof SelectPrimitive.Portal>["container"];
};

function SelectContent({className, children, container, position = "popper", sideOffset = 4, ...props}: SelectContentProps) {
    const menu = useContext(MenuSelectContext);
    if (menu) {
        return (
            <DropdownMenu.Portal container={container}>
                <DropdownMenu.Content data-slot="select-content" align="start" sideOffset={sideOffset}
                    className={cn(contentStyles, "max-h-(--radix-dropdown-menu-content-available-height) min-w-(--radix-dropdown-menu-trigger-width) max-w-(--radix-dropdown-menu-content-available-width) p-1", className)}
                    {...props}>
                    {menu.multiple ? children : <DropdownMenu.RadioGroup value={menu.value} onValueChange={menu.onValueChange}>
                        {children}
                    </DropdownMenu.RadioGroup>}
                </DropdownMenu.Content>
            </DropdownMenu.Portal>
        );
    }
    return (
        <SelectPrimitive.Portal container={container}>
            <SelectPrimitive.Content data-slot="select-content" position={position} sideOffset={sideOffset}
                className={cn(contentStyles, "max-h-(--radix-select-content-available-height) min-w-(--radix-select-trigger-width) max-w-(--radix-select-content-available-width)", className)}
                {...props}>
                <SelectPrimitive.ScrollUpButton className="flex cursor-default items-center justify-center py-1">
                    <MdKeyboardArrowUp className="size-4" aria-hidden="true"/>
                </SelectPrimitive.ScrollUpButton>
                <SelectPrimitive.Viewport className="p-1">{children}</SelectPrimitive.Viewport>
                <SelectPrimitive.ScrollDownButton className="flex cursor-default items-center justify-center py-1">
                    <MdKeyboardArrowDown className="size-4" aria-hidden="true"/>
                </SelectPrimitive.ScrollDownButton>
            </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
    );
}

function SelectItem({className, children, onSelect, value, ...props}: ComponentProps<typeof SelectPrimitive.Item>) {
    const menu = useContext(MenuSelectContext);
    const Indicator = menu ? DropdownMenu.ItemIndicator : SelectPrimitive.ItemIndicator;
    const content = (
        <>
            <span className="absolute right-2 flex size-3.5 items-center justify-center">
                <Indicator><MdCheck className="size-4" aria-hidden="true"/></Indicator>
            </span>
            {menu ? children : <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>}
        </>
    );
    if (menu?.multiple) {
        return (
            <DropdownMenu.CheckboxItem data-slot="select-item" className={cn(itemStyles, className)}
                checked={menu.value.includes(value)}
                onCheckedChange={checked => menu.onValueChange(checked
                    ? [...menu.value.filter(item => item !== value), value]
                    : menu.value.filter(item => item !== value))}
                onSelect={event => event.preventDefault()} {...props}>
                {content}
            </DropdownMenu.CheckboxItem>
        );
    }
    return menu
        ? <DropdownMenu.RadioItem data-slot="select-item" value={value} className={cn(itemStyles, className)} {...props}>{content}</DropdownMenu.RadioItem>
        : <SelectPrimitive.Item data-slot="select-item" value={value} className={cn(itemStyles, className)} onSelect={onSelect} {...props}>{content}</SelectPrimitive.Item>;
}

function SelectAction({className, onSelect, ...props}: ComponentProps<typeof DropdownMenu.Item>) {
    const menu = useContext(MenuSelectContext);
    if (!menu) {
        throw new Error("SelectAction requires a multiple or expandable Select.");
    }
    return (
        <DropdownMenu.Item data-slot="select-action" className={cn(itemStyles, "pr-2", className)}
            onSelect={event => {event.preventDefault(); onSelect?.(event);}} {...props}/>
    );
}

function SelectGroup(props: ComponentProps<typeof SelectPrimitive.Group>) {
    const menu = useContext(MenuSelectContext);
    const Group = menu ? DropdownMenu.Group : SelectPrimitive.Group;
    return <Group data-slot="select-group" {...props}/>;
}

function SelectLabel({className, ...props}: ComponentProps<typeof SelectPrimitive.Label>) {
    const menu = useContext(MenuSelectContext);
    const Label = menu ? DropdownMenu.Label : SelectPrimitive.Label;
    return <Label data-slot="select-label" className={cn("flex items-center gap-1.5 px-2 py-1.5 text-sm font-semibold text-tertiary-600 dark:text-tertiary-400", className)} {...props}/>;
}

function SelectSeparator({className, ...props}: ComponentProps<typeof SelectPrimitive.Separator>) {
    const menu = useContext(MenuSelectContext);
    const Separator = menu ? DropdownMenu.Separator : SelectPrimitive.Separator;
    return <Separator data-slot="select-separator" className={cn("-mx-1 my-1 h-px bg-tertiary-200 dark:bg-tertiary-700", className)} {...props}/>;
}

function SelectCollapsibleGroup({label, textValue, children, defaultOpen = false}: {
    label: ReactNode;
    textValue: string;
    children: ReactNode;
    defaultOpen?: boolean;
}) {
    const menu = useContext(MenuSelectContext);
    const [open, setOpen] = useState(defaultOpen);
    const triggerRef = useRef<HTMLDivElement>(null);
    const labelId = useId();
    const contentId = useId();

    if (!menu) {
        throw new Error("SelectCollapsibleGroup requires a multiple or expandable Select.");
    }

    return (
        <DropdownMenu.Group data-slot="select-collapsible-group" aria-labelledby={labelId}
            onKeyDown={event => {
                if (event.key === "ArrowLeft" && open) {
                    event.preventDefault();
                    triggerRef.current?.focus();
                    setOpen(false);
                }
            }}>
            <DropdownMenu.Item ref={triggerRef} id={labelId} textValue={textValue}
                aria-expanded={open} aria-controls={contentId}
                className={cn(itemStyles, "justify-between pr-2")}
                onSelect={event => {event.preventDefault(); setOpen(previous => !previous);}}
                onKeyDown={event => {
                    if (event.key === "ArrowRight") {
                        event.preventDefault();
                        setOpen(true);
                    }
                }}>
                <span className="flex items-center gap-1.5">{label}</span>
                <MdKeyboardArrowDown className={cn("size-4", open && "rotate-180")} aria-hidden="true"/>
            </DropdownMenu.Item>
            <div id={contentId} role="group" aria-labelledby={labelId} hidden={!open}>
                {open && children}
            </div>
        </DropdownMenu.Group>
    );
}

export {Select, SelectAction, SelectCollapsibleGroup, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, SelectValue};