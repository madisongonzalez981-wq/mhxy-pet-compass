import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import App from "../src/App";

describe("App", () => {
  beforeEach(() => localStorage.clear());

  it("renders the market and opens the import dialog", () => {
    render(<App />);
    expect(screen.getByText("召唤兽市场")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "链接估价" })).toBeInTheDocument();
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

  it("applies the 109 xumi preset in one click", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /109 五开须弥/ }));
    expect(screen.getByRole("checkbox", { name: /须弥真言必选/ })).toBeChecked();
    expect(screen.getByRole("spinbutton", { name: /预算上限/ })).toHaveValue(700);
    const rows = screen.getAllByRole("row").slice(1);
    expect(rows.every((row) => row.textContent?.includes("须弥"))).toBe(true);
  });

  it("can save and isolate favorite listings", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "收藏 青瓷·高速须弥" }));
    fireEvent.click(screen.getByRole("button", { name: "收藏 1" }));
    expect(screen.getAllByRole("row")).toHaveLength(2);
  });

  it("supports a speed-blood preset instead of only xumi", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /高速配速血宠/ }));
    const rows = screen.getAllByRole("row").slice(1);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((row) => row.textContent?.includes("配速血宠"))).toBe(true);
  });

  it("shows an expired-message returned by the link reader", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => new Response(JSON.stringify({ error: "该商品已失效：该商品信息已过期" }), {
      status: 410,
      headers: { "Content-Type": "application/json" },
    });
    render(<App />);
    fireEvent.change(screen.getByRole("textbox", { name: "藏宝阁商品链接" }), { target: { value: "https://xyq-m.cbg.163.com/cgi/mweb/equip/982/demo" } });
    fireEvent.click(screen.getByRole("button", { name: "读取并估价" }));
    expect(await screen.findByText(/商品信息已过期/)).toBeInTheDocument();
    globalThis.fetch = originalFetch;
  });
});
