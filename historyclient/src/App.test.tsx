import {render, screen} from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import {beforeEach, describe, expect, it, vi} from "vitest"
import App from "./App"
import type {IntervalSession} from  "./session"
import {listSessions, removeSession} from "./sessionApi"

vi.mock("./sessionApi")

const session: IntervalSession = {
    id: "one",
    startedAt: new Date(2026, 10, 30, 14, 1).toISOString(),
    totalMs: 125_000,
    rounds: 3,
    workMs: 30_000,
    restMs: 10_000,
}

describe("App", () => {
    beforeEach(() => {
        vi.resetAllMocks()
    })

    it("shows the saved sessions", async () => {
        vi.mocked(listSessions).mockResolvedValue([session])

        render(<App />)

        expect(screen.getByText("Loading…")).toBeInTheDocument()
        expect(await screen.findByText("2026-11-30 14:01")).toBeInTheDocument()
        expect(screen.getByText("02:05")).toBeInTheDocument()
        expect(screen.getByText("0:30 / 0:10")).toBeInTheDocument()
    })

    it("empty sessions list, shows no saved sessions", async () => {
        vi.mocked(listSessions).mockResolvedValue([])

        render(<App />)

        expect(screen.getByText("Loading…")).toBeInTheDocument()
        expect(await screen.findByText("No saved sessions yet.")).toBeInTheDocument()
    })

    it("error getting sessions list, shows error message", async () => {
        vi.mocked(listSessions).mockRejectedValue(new Error("Couldn't load sessions"))

        render(<App />)

        expect(screen.getByText("Loading…")).toBeInTheDocument()
        expect(await screen.findByText(/Couldn't load history sessions/)).toBeInTheDocument()
    })

    it("no sessions left after removal", async () => {
        vi.mocked(listSessions).mockResolvedValue([session])
        vi.mocked(removeSession).mockResolvedValue()

        render(<App />)

        expect(await screen.findByText("2026-11-30 14:01")).toBeInTheDocument()
        const button = await screen.findByRole("button", {name: /Delete session/})
        await userEvent.click(button)
        expect(removeSession).toHaveBeenCalledWith("one")
        expect(await screen.findByText("No saved sessions yet.")).toBeInTheDocument()
    })

    it("error when deleting session", async () => {
        vi.mocked(listSessions).mockResolvedValue([session])
        vi.mocked(removeSession).mockRejectedValue(new Error("Couldn't remove session"))

        render(<App />)

        expect(await screen.findByText("2026-11-30 14:01")).toBeInTheDocument()
        const button = await screen.findByRole("button", {name: /Delete session/})
        await userEvent.click(button)
        expect(removeSession).toHaveBeenCalledWith("one")
        expect(await screen.findByRole("alert")).toBeInTheDocument()
        expect(screen.getByText("2026-11-30 14:01")).toBeInTheDocument()
    })
})
