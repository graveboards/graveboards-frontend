import {type ComponentProps, type FC} from "react";
import {cva, type VariantProps} from "class-variance-authority";
import {cn} from "@/lib/utils";
import {Slot} from "@radix-ui/react-slot";

const buttonVariants = cva(
    'whitespace-nowrap flex items-center justify-center gap-2 overflow-hidden shrink-0 transition-[color,background-color,border-color,opacity] duration-300 ease-in-out cursor-pointer',
    {
        variants: {
            size: {
                'xs': 'h-6',
                'sm': 'h-8',
                'md': 'h-10',
                'lg': 'h-12'
            },
            rounded: {
                'sm': 'rounded-xs px-2',
                'md': 'rounded-md px-2',
                'lg': 'rounded-lg px-4',
                'xl': 'rounded-xl px-6',
                '2xl': 'rounded-2xl px-6',
                '3xl': 'rounded-3xl px-6',
                'full': 'rounded-full px-6',
            },
            variant: {
                'fill': 'text-white bg-primary-500 hover:bg-primary-400 active:bg-primary-300 disabled:text-tertiary-600 disabled:bg-tertiary-200 dark:disabled:text-tertiary-900 dark:disabled:bg-tertiary-500',
                'tertiary-fill': 'text-black dark:text-white bg-tertiary-100 hover:bg-tertiary-200 active:bg-tertiary-300 dark:bg-tertiary-900 hover:dark:bg-tertiary-800 active:dark:bg-tertiary-700 disabled:text-tertiary-600 disabled:bg-tertiary-200 dark:disabled:text-tertiary-900 dark:disabled:bg-tertiary-500',
                'outline-solid': 'text-primary-500 bg-transparent border-2 border-primary-500 hover:bg-primary-100 active:bg-primary-200 dark:border-primary-500 dark:hover:bg-primary-400 dark:hover:text-white dark:active:bg-primary-300 dark:active:text-white disabled:text-tertiary-600 disabled:border-tertiary-600 dark:disabled:text-tertiary-700 dark:disabled:border-tertiary-700 dark:disabled:border-2',
                'clear': 'text-tertiary-600 dark:text-tertiary-400 hover:text-tertiary-800 dark:hover:text-tertiary-100 bg-transparent hover:bg-tertiary-100 dark:hover:bg-tertiary-900 active:bg-tertiary-200 dark:active:bg-tertiary-800',
                'destructive-clear': 'text-primary-600 dark:text-primary-400 bg-transparent hover:bg-primary-500/10 active:bg-primary-500/20 disabled:opacity-50',
            },
        },
        defaultVariants: {
            size: 'md',
            rounded: 'md',
            variant: 'fill',
        }
    }
)

type ButtonProps = ComponentProps<"button"> & VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
}

const Button: FC<ButtonProps> = ({className, size, rounded, variant, asChild = false, ...props}) => {
    const Comp = asChild ? Slot : 'button';

    return (
        <Comp className={cn(buttonVariants({className, size, rounded, variant}))} {...props} />
    );
}

Button.displayName = 'Button';

export {Button, buttonVariants};
