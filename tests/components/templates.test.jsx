import { fireEvent, render, screen } from "@testing-library/react"
import { expect, it, vi } from "vitest"

import TemplateList from "../../src/features/templates/TemplateList.jsx"

it("requires confirmation, reports failures and clears feedback after success", () => {
    const loadTemplate = vi.fn().mockReturnValueOnce(true).mockReturnValueOnce(false).mockReturnValueOnce(true)
    HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", "") }
    HTMLDialogElement.prototype.close = function () { this.removeAttribute("open") }
    const onLoaded = vi.fn()
    render(<TemplateList projects={{ loadTemplate }} onLoaded={onLoaded} />)
    fireEvent.click(screen.getByRole("button", { name: "Load HTML basics" }))
    expect(screen.getByRole("alertdialog", { name: "Replace Current Work?" })).toHaveTextContent("Saved Projects will not be changed")
    fireEvent.click(screen.getByRole("button", { name: "Keep Current Work" }))
    expect(loadTemplate).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole("button", { name: "Load HTML basics" }))
    fireEvent.click(screen.getByRole("button", { name: "Load template" }))
    expect(loadTemplate).toHaveBeenCalledWith("html-basics")
    expect(onLoaded).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole("status", { name: "Template loading" })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Load Interactive counter" }))
    fireEvent.click(screen.getByRole("button", { name: "Load template" }))
    expect(screen.getByRole("alert", { name: "Template loading" })).toHaveTextContent("Current Work is unchanged")
    expect(onLoaded).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole("button", { name: "Load HTML basics" }))
    fireEvent.click(screen.getByRole("button", { name: "Load template" }))
    expect(screen.queryByRole("alert", { name: "Template loading" })).not.toBeInTheDocument()
})
