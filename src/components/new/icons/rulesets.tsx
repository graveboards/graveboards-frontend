import React, {type SVGProps} from 'react';
import {GameMode} from "@/types/beatmapset";

const RULESET_NAMES: Record<GameMode, string> = {
    osu: "osu!",
    taiko: "osu!taiko",
    fruits: "osu!catch",
    mania: "osu!mania",
};

/** Named by default, since the icon is often the only sign of the game mode; set `decorative` next to a visible mode name. */
const RulesetIcon = ({ruleset, decorative = false}: { ruleset: GameMode, decorative?: boolean }) => {
    const Icon = {osu: OsuRuleset, mania: ManiaRuleset, fruits: FruitsRuleset, taiko: TaikoRuleset}[ruleset];
    if (!Icon) return null;

    return decorative ? <Icon aria-hidden="true"/> : <Icon role="img" aria-label={RULESET_NAMES[ruleset]}/>;
};

const ManiaRuleset = (props: SVGProps<SVGSVGElement>) => {
    return (
        <svg width="1em" height="1em" viewBox="0 0 91 91" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
            <path
                d="M81 45.5C81 25.8939 65.1061 10 45.5 10C25.8939 10 10 25.8939 10 45.5C10 65.1061 25.8939 81 45.5 81V91C20.371 91 0 70.629 0 45.5C0 20.371 20.371 0 45.5 0C70.629 0 91 20.371 91 45.5C91 70.629 70.629 91 45.5 91V81C65.1061 81 81 65.1061 81 45.5Z"
                fill="currentColor"/>
            <path
                d="M40 21.5C40 18.4624 42.4624 16 45.5 16C48.5376 16 51 18.4624 51 21.5V69.5C51 72.5376 48.5376 75 45.5 75C42.4624 75 40 72.5376 40 69.5V21.5Z"
                fill="currentColor"/>
            <path
                d="M40 21.5C40 18.4624 42.4624 16 45.5 16C48.5376 16 51 18.4624 51 21.5V69.5C51 72.5376 48.5376 75 45.5 75C42.4624 75 40 72.5376 40 69.5V21.5Z"
                fill="currentColor"/>
            <path
                d="M56 35.5C56 32.4624 58.4624 30 61.5 30C64.5376 30 67 32.4624 67 35.5V55.5C67 58.5376 64.5376 61 61.5 61C58.4624 61 56 58.5376 56 55.5V35.5Z"
                fill="currentColor"/>
            <path
                d="M24 35.5C24 32.4624 26.4624 30 29.5 30C32.5376 30 35 32.4624 35 35.5V55.5C35 58.5376 32.5376 61 29.5 61C26.4624 61 24 58.5376 24 55.5V35.5Z"
                fill="currentColor"/>
        </svg>
    )
}

const OsuRuleset = (props: SVGProps<SVGSVGElement>) => {
    return (
        <svg width="1em" height="1em" viewBox="0 0 91 91" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
            <path
                d="M81 45.5C81 25.8939 65.1061 10 45.5 10C25.8939 10 10 25.8939 10 45.5C10 65.1061 25.8939 81 45.5 81V91C20.371 91 0 70.629 0 45.5C0 20.371 20.371 0 45.5 0C70.629 0 91 20.371 91 45.5C91 70.629 70.629 91 45.5 91V81C65.1061 81 81 65.1061 81 45.5Z"
                fill="currentColor"/>
            <path fillRule="evenodd" clipRule="evenodd"
                  d="M45.5 22.9828C57.9264 22.9828 68 33.0641 68 45.5C68 57.9359 57.9264 68.0172 45.5 68.0172C33.0736 68.0172 23 57.9359 23 45.5C23 33.0641 33.0736 22.9828 45.5 22.9828Z"
                  fill="currentColor"/>
        </svg>
    )
}

const FruitsRuleset = (props: SVGProps<SVGSVGElement>) => {
    return (
        <svg width="1em" height="1em" viewBox="0 0 91 91" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
            <path
                d="M81 45.5C81 25.8939 65.1061 10 45.5 10C25.8939 10 10 25.8939 10 45.5C10 65.1061 25.8939 81 45.5 81V91C20.371 91 0 70.629 0 45.5C0 20.371 20.371 0 45.5 0C70.629 0 91 20.371 91 45.5C91 70.629 70.629 91 45.5 91V81C65.1061 81 81 65.1061 81 45.5Z"
                fill="currentColor"/>
            <path
                d="M48 30C48 34.4183 44.4183 38 40 38C35.5817 38 32 34.4183 32 30C32 25.5817 35.5817 22 40 22C44.4183 22 48 25.5817 48 30Z"
                fill="currentColor"/>
            <path
                d="M48 60C48 64.4183 44.4183 68 40 68C35.5817 68 32 64.4183 32 60C32 55.5817 35.5817 52 40 52C44.4183 52 48 55.5817 48 60Z"
                fill="currentColor"/>
            <path
                d="M65 45C65 49.4183 61.4183 53 57 53C52.5817 53 49 49.4183 49 45C49 40.5817 52.5817 37 57 37C61.4183 37 65 40.5817 65 45Z"
                fill="currentColor"/>
        </svg>
    )
}

export const TaikoRuleset = (props: SVGProps<SVGSVGElement>) => {
    return (
        <svg width="1em" height="1em" viewBox="0 0 91 91" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
            <path
                d="M81 45.5C81 25.8939 65.1061 10 45.5 10C25.8939 10 10 25.8939 10 45.5C10 65.1061 25.8939 81 45.5 81V91C20.371 91 0 70.629 0 45.5C0 20.371 20.371 0 45.5 0C70.629 0 91 20.371 91 45.5C91 70.629 70.629 91 45.5 91V81C65.1061 81 81 65.1061 81 45.5Z"
                fill="currentColor"/>
            <path fillRule="evenodd" clipRule="evenodd"
                  d="M45.5 23C57.9431 23 68.0303 33.0736 68.0303 45.5C68.0303 57.9264 57.9431 68 45.5 68C33.0569 68 22.9697 57.9264 22.9697 45.5C22.9697 33.0736 33.0569 23 45.5 23ZM42.0632 31.0256C35.495 32.5751 30.6071 38.4673 30.6071 45.5C30.6071 52.5327 35.4951 58.4241 42.0632 59.9736V31.0256ZM48.9368 59.9736C55.5049 58.4241 60.3929 52.5327 60.3929 45.5C60.3929 38.4673 55.505 32.5751 48.9368 31.0256V59.9736Z"
                  fill="currentColor"/>
        </svg>
    )
}

export default RulesetIcon;