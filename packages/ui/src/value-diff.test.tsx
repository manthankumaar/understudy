import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ValueDiff } from "./value-diff";

describe("ValueDiff", () => {
  it("returns nothing when previous is missing", () => {
    const { container } = render(
      <ValueDiff previous={null} current={12} type="number" />,
    );
    expect(container.firstChild).toBeNull();
  });

  it("shows no-change copy when values match", () => {
    render(<ValueDiff previous={12} current={12} type="number" />);
    expect(screen.getByText("No change from last run")).toBeTruthy();
  });

  it("shows previous and current when values differ", () => {
    render(<ValueDiff previous={12} current={0} type="number" />);
    expect(screen.getByText("12")).toBeTruthy();
    expect(screen.getByText("0")).toBeTruthy();
  });
});
