import {Color4} from "./color4";

type ColorStop = [number, string];

export class ColorUtils {
    static toColor4FromHex(hex: string): Color4 {
        const value = hex.replace("#", "");
        const bigint = parseInt(value.slice(0, 6), 16);
        const r = (bigint >> 16) & 255;
        const g = (bigint >> 8) & 255;
        const b = bigint & 255;
        const a = value.length === 8 ? parseInt(value.slice(6, 8), 16) / 255 : 1;
        return new Color4(r / 255, g / 255, b / 255, a);
    }

    static toHexFromColor4(color: Color4): string {
        const to255 = (c: number) => Math.round(c * 255);
        return `#${((1 << 24) + (to255(color.r) << 16) + (to255(color.g) << 8) + to255(color.b)).toString(16).slice(1)}${((1 << 8) + to255(color.a)).toString(16).slice(1)}`;
    }

    static toHexFromRgb(r: number, g: number, b: number): string {
        const to255 = (c: number) => Math.round(c * 255);
        return `#${((1 << 24) + (to255(r) << 16) + (to255(g) << 8) + to255(b)).toString(16).slice(1)}`;
    }

    private static relativeLuminance(color: Color4): number {
        const linearize = (channel: number) =>
            channel <= 0.03928 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);
        return 0.2126 * linearize(color.r) + 0.7152 * linearize(color.g) + 0.0722 * linearize(color.b);
    }

    private static contrastingBlackOrWhite(backgroundHex: string): string {
        // Equal-contrast crossover between #000000 and #ffffff occurs at L = sqrt(0.0525) - 0.05 (~0.1791),
        // guaranteeing >= 4.58:1 contrast against any opaque background color.
        const luminance = this.relativeLuminance(this.toColor4FromHex(backgroundHex));
        return luminance > 0.1791287847 ? "#000000" : "#ffffff";
    }

    private static interpolateStops(stops: ColorStop[], starDifficulty: number): string {
        const roundedDifficulty = Math.round(starDifficulty * 100) / 100;

        for (let i = 1; i < stops.length; i++) {
            const [stop1Pos, stop1Color] = stops[i - 1];
            const [stop2Pos, stop2Color] = stops[i];

            if (roundedDifficulty <= stop2Pos) {
                const t = (roundedDifficulty - stop1Pos) / (stop2Pos - stop1Pos);
                const color1 = this.toColor4FromHex(stop1Color);
                const color2 = this.toColor4FromHex(stop2Color);

                const r = color1.r + (color2.r - color1.r) * t;
                const g = color1.g + (color2.g - color1.g) * t;
                const b = color1.b + (color2.b - color1.b) * t;
                const a = color1.a + (color2.a - color1.a) * t;

                return this.toHexFromColor4(new Color4(r, g, b, a));
            }
        }

        return stops[stops.length - 1][1];
    }

    static forStarRating(starDifficulty: number): string {
        const stops: ColorStop[] = [
            [0.0, "#aaaaaa"],
            [0.1, "#aaaaaa"],
            [0.1, "#4290fb"],
            [1.25, "#4fc0ff"],
            [2.0, "#4fffd5"],
            [2.5, "#7cff4f"],
            [3.3, "#f6f05c"],
            [4.2, "#ff8068"],
            [4.9, "#ff4e6f"],
            [5.8, "#c645b8"],
            [6.7, "#6563de"],
            [7.7, "#18158e"],
            [9.0, "#000000"],
        ];

        return this.interpolateStops(stops, starDifficulty);
    }

    static forStarRatingText(starDifficulty: number): string {
        const roundedDifficulty = Math.round(starDifficulty * 100) / 100;

        if (roundedDifficulty < 7.0) {
            return this.contrastingBlackOrWhite(this.forStarRating(starDifficulty));
        }

        if (roundedDifficulty < 9.0) {
            return "#ffd966";
        }

        const stops: ColorStop[] = [
            [9.0, "#f6f05c"],
            [9.9, "#ff8068"],
            [10.6, "#ff4e6f"],
            [11.5, "#c645b8"],
            [12.4, "#7472e8"],
        ];

        return this.interpolateStops(stops, starDifficulty);
    }

    static forStarRatingDark(starDifficulty: number): string {
        const color = this.toColor4FromHex(this.forStarRating(starDifficulty));
        const progress = Math.min(Math.max((starDifficulty - 6.5) / 2.5, 0), 1);

        if (progress === 0) {
            return this.toHexFromColor4(color);
        }

        const max = Math.max(color.r, color.g, color.b);
        const min = Math.min(color.r, color.g, color.b);
        let hue = 0;
        let saturation = 0;
        const lightness = (max + min) / 2;

        if (max !== min) {
            const delta = max - min;
            saturation = lightness > 0.5
                ? delta / (2 - max - min)
                : delta / (max + min);

            if (max === color.r) {
                hue = (color.g - color.b) / delta + (color.g < color.b ? 6 : 0);
            } else if (max === color.g) {
                hue = (color.b - color.r) / delta + 2;
            } else {
                hue = (color.r - color.g) / delta + 4;
            }

            hue /= 6;
        }

        const adjustedLightness = lightness + (1 - lightness) * progress;

        if (saturation === 0) {
            return this.toHexFromColor4(new Color4(
                adjustedLightness,
                adjustedLightness,
                adjustedLightness,
                color.a
            ));
        }

        const hueToRgb = (p: number, q: number, t: number) => {
            if (t < 0) t += 1;
            if (t > 1) t -= 1;
            if (t < 1 / 6) return p + (q - p) * 6 * t;
            if (t < 1 / 2) return q;
            if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
            return p;
        };

        const q = adjustedLightness < 0.5
            ? adjustedLightness * (1 + saturation)
            : adjustedLightness + saturation - adjustedLightness * saturation;
        const p = 2 * adjustedLightness - q;

        return this.toHexFromColor4(new Color4(
            hueToRgb(p, q, hue + 1 / 3),
            hueToRgb(p, q, hue),
            hueToRgb(p, q, hue - 1 / 3),
            color.a
        ));
    }

    static forStarRatingTextDark(starDifficulty: number): string {
        const roundedDifficulty = Math.round(starDifficulty * 100) / 100;

        if (roundedDifficulty < 9.0) {
            return this.contrastingBlackOrWhite(this.forStarRatingDark(starDifficulty));
        }

        const stops: ColorStop[] = [
            [9.0, "#000000"],
            [9.9, "#b8321a"],
            [10.6, "#c41e42"],
            [11.5, "#9c2790"],
            [12.4, "#4c4ac4"],
        ];

        return this.interpolateStops(stops, starDifficulty);
    }
}
