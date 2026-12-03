"use client";

import {useEffect} from "react";
import {animate, motion, useMotionValue, useReducedMotion, useTransform} from "motion/react";

interface AnimatedNumberProps {
    className?: string;
    precision?: number;
    suffix?: string;
    value: number;
}

const numberFormatters = new Map<number, Intl.NumberFormat>();

const formatNumber = (value: number, precision: number) => {
    let formatter = numberFormatters.get(precision);

    if (!formatter) {
        formatter = new Intl.NumberFormat("en", {
            maximumFractionDigits: precision,
        });
        numberFormatters.set(precision, formatter);
    }

    return formatter.format(value);
};

const AnimatedNumber = ({className, precision = 2, suffix = "", value}: AnimatedNumberProps) => {
    const reduceMotion = useReducedMotion();
    const animatedValue = useMotionValue(value);
    const formattedValue = useTransform(
        animatedValue,
        (current) => `${formatNumber(current, precision)}${suffix}`,
    );

    useEffect(() => {
        if (reduceMotion) {
            animatedValue.set(value);
            return;
        }

        const controls = animate(animatedValue, value, {
            duration: 0.5,
            ease: [0.22, 1, 0.36, 1],
        });

        return controls.stop;
    }, [animatedValue, reduceMotion, value]);

    return (
        <motion.span className={className}>
            {formattedValue}
        </motion.span>
    );
};

export default AnimatedNumber;
