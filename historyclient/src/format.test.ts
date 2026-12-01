import {describe, expect, it} from "vitest"
import {formatSetting, formatDuration, formatStart} from "./format"

describe("format functions", () => {

    it('format date to "yyyy-MM-dd HH:mm"', () => {
        const dateAsIso = new Date(2026, 10, 30, 14, 1).toISOString()

        expect(formatStart(dateAsIso)).toBe('2026-11-30 14:01')
    });

    it('format duration to "HH:mm:ss or mm:ss"', () => {
        const hourDuration = 12_312_000
        const minutesDuration = 2_310_000
        const oneHourDuration = 3_600_000
        const secondDuration = 15_900

        expect(formatDuration(hourDuration)).toBe("3:25:12")
        expect(formatDuration(minutesDuration)).toBe("38:30")
        expect(formatDuration(oneHourDuration)).toBe("1:00:00")
        expect(formatDuration(secondDuration)).toBe("00:15")
    });

    it('format settings of rounds', () => {
        const settingOne = 300_000
        const settingTwo = 1_350_000

        expect(formatSetting(settingOne)).toBe("5:00")
        expect(formatSetting(settingTwo)).toBe("22:30")
    });

})
