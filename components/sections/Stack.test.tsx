import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { StackViewProps } from "@/components/stack/StackView";
import { Stack } from "./Stack";

const stackView = vi.hoisted(() => ({ props: {} as StackViewProps }));

vi.mock("@/components/stack/StackView", async (importOriginal) => {
  const { StackView } =
    await importOriginal<typeof import("@/components/stack/StackView")>();
  return {
    StackView: (props: StackViewProps) => {
      stackView.props = props;
      return <StackView {...props} />;
    },
  };
});

describe("Stack section", () => {
  afterEach(() => {
    cleanup();
  });

  it("shows the still image and one result per layer, top to bottom", () => {
    render(<Stack />);

    expect(
      screen.getByRole("heading", { level: 2, name: "How I build" }),
    ).toBeDefined();
    expect(
      screen
        .getByRole("img", { name: /^The Stack: three layers/ })
        .getAttribute("src"),
    ).toContain("stack-still-light");
    expect(
      screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent),
    ).toEqual(["Interface", "API", "Data"]);
    for (const value of ["4s → 0", "~50×", "5"]) {
      expect(screen.getByText(value)).toBeDefined();
    }
  });

  it("marks only the hovered layer as active and clears it on leave", () => {
    render(<Stack />);
    const [first, second] = screen.getAllByRole("listitem");

    fireEvent.pointerEnter(second!);
    expect(second!.dataset.active).toBe("true");
    expect(first!.dataset.active).toBeUndefined();

    fireEvent.pointerLeave(second!);
    expect(second!.dataset.active).toBeUndefined();
  });

  it("keeps the rows and the model in step, whichever one is hovered", () => {
    render(<Stack />);
    const [first, , third] = screen.getAllByRole("listitem");

    fireEvent.pointerEnter(first!);
    expect(stackView.props.activeLayer).toBe(0);
    fireEvent.pointerLeave(first!);
    expect(stackView.props.activeLayer).toBeNull();

    act(() => stackView.props.onLayerHover?.(2));
    expect(third!.dataset.active).toBe("true");
    act(() => stackView.props.onLayerHover?.(null));
    expect(third!.dataset.active).toBeUndefined();
  });
});
