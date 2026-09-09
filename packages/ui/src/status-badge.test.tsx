import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StatusBadge } from "./status-badge";

describe("StatusBadge", () => {
  it("renders the healthy label", () => {
    render(<StatusBadge status="healthy" />);
    expect(screen.getByText("Healthy")).toBeTruthy();
  });

  it("renders quarantined with accessible label", () => {
    render(<StatusBadge status="quarantined" />);
    expect(screen.getByLabelText(/Quarantined/i)).toBeTruthy();
  });
});
