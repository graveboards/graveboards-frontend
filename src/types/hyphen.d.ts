// The part of the `hyphen` package this app uses; each language is its own module, such as `hyphen/en-us`.
declare module "hyphen/*" {
    export function hyphenateSync(text: string, options?: {hyphenChar?: string; minWordLength?: number}): string;
    const hyphen: {hyphenateSync: typeof hyphenateSync};
    export default hyphen;
}
