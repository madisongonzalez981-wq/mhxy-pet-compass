import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import App from "../src/App";

describe("App", () => {
  beforeEach(() => localStorage.clear());

  it("renders the market and opens the import dialog", () => {
    render(<App />);
    expect(screen.getByText("召唤兽市场")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /导入商品/ }));
    expect(screen.getByRole("dialog", { name: "导入召唤兽" })).toBeInTheDocument();
  });

  it("filters to xumi listings", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("checkbox", { name: /须弥真言必选/ }));
    const rows = screen.getAllByRole("row").slice(1);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((row) => row.textContent?.includes("须弥"))).toBe(true);
  });
});
