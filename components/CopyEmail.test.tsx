import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CopyEmail } from "./CopyEmail";

const EMAIL = "jobga1234@gmail.com";

let originalClipboardDescriptor: PropertyDescriptor | undefined;

function stubClipboard(writeText?: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: writeText ? { writeText } : undefined,
  });
}

describe("CopyEmail", () => {
  beforeEach(() => {
    originalClipboardDescriptor = Object.getOwnPropertyDescriptor(
      navigator,
      "clipboard",
    );
  });

  afterEach(() => {
    cleanup();
    window.getSelection()?.removeAllRanges();
    if (originalClipboardDescriptor) {
      Object.defineProperty(navigator, "clipboard", originalClipboardDescriptor);
    } else {
      Reflect.deleteProperty(navigator, "clipboard");
    }
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("shows Copied for 2 seconds when clipboard write succeeds", async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubClipboard(writeText);

    render(<CopyEmail email={EMAIL} />);

    const button = screen.getByRole("button", { name: "Copy email" });
    await act(async () => {
      fireEvent.click(button);
      await Promise.resolve();
    });

    expect(writeText).toHaveBeenCalledWith(EMAIL);
    expect(screen.getByRole("status").textContent).toBe("Copied");

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("selects the email and shows manual copy hint when clipboard write rejects", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockRejectedValue(new Error("denied"));
    stubClipboard(writeText);

    render(<CopyEmail email={EMAIL} />);

    await user.click(screen.getByRole("button", { name: "Copy email" }));

    expect(screen.getByRole("status").textContent).toBe(
      "Press Ctrl+C / ⌘C to copy",
    );
    expect(window.getSelection()?.toString()).toBe(EMAIL);
  });

  it("selects the email and shows manual copy hint when navigator.clipboard is undefined", async () => {
    const user = userEvent.setup();
    stubClipboard(undefined);

    render(<CopyEmail email={EMAIL} />);

    await user.click(screen.getByRole("button", { name: "Copy email" }));

    expect(screen.getByRole("status").textContent).toBe(
      "Press Ctrl+C / ⌘C to copy",
    );
    expect(window.getSelection()?.toString()).toBe(EMAIL);
  });

  it("ignores stale clipboard resolutions after unmount or a newer click", async () => {
    let rejectFirst!: (reason?: unknown) => void;
    let resolveSecond!: () => void;
    const writeText = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<void>((_resolve, reject) => {
            rejectFirst = reject;
          }),
      )
      .mockImplementationOnce(
        () =>
          new Promise<void>((resolve) => {
            resolveSecond = resolve;
          }),
      );
    stubClipboard(writeText);

    render(<CopyEmail email={EMAIL} />);
    const button = screen.getByRole("button", { name: "Copy email" });

    fireEvent.click(button);
    fireEvent.click(button);

    await act(async () => {
      resolveSecond();
      await Promise.resolve();
    });
    expect(screen.getByRole("status").textContent).toBe("Copied");

    await act(async () => {
      rejectFirst(new Error("stale failure"));
      await Promise.resolve();
    });
    expect(screen.getByRole("status").textContent).toBe("Copied");
  });
});
