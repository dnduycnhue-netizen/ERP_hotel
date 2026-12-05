import { describe, expect, it } from "vitest";

import {
  MENU_CLASS_META,
  filterMenuRows,
  menuClassLabel,
} from "@/components/restaurant/menu-engineering-table";
import type { MenuEngRow } from "@/features/menu-engineering/types";

function row(over: Partial<MenuEngRow> & { recipe_id: string }): MenuEngRow {
  return {
    code: "ALA-01",
    name: "Món thử",
    group_name: "Món chính",
    qty: 10,
    revenue: 100000,
    avg_price: 10000,
    unit_cost: 4000,
    cm: 6000,
    margin_total: 60000,
    share_pct: 10,
    class: "star",
    ...over,
  };
}

/** W2-B — lọc nhanh theo phân loại và nhãn/màu badge Menu Engineering. */
describe("filterMenuRows", () => {
  const rows = [row({ recipe_id: "r1", class: "star" }), row({ recipe_id: "r2", class: "dog" })];

  it("trả toàn bộ khi không lọc hoặc class lạ", () => {
    expect(filterMenuRows(rows, undefined)).toEqual(rows);
    expect(filterMenuRows(rows, "all")).toEqual(rows);
    expect(filterMenuRows(rows, "nope")).toEqual(rows);
  });

  it("chỉ giữ đúng phân loại", () => {
    expect(filterMenuRows(rows, "star").map((r) => r.recipe_id)).toEqual(["r1"]);
    expect(filterMenuRows(rows, "dog").map((r) => r.recipe_id)).toEqual(["r2"]);
    expect(filterMenuRows(rows, "puzzle")).toEqual([]);
  });
});

describe("menuClassLabel / MENU_CLASS_META", () => {
  it("nhãn tiếng Việt đủ 5 phân loại", () => {
    expect(menuClassLabel("star")).toBe("Ngôi sao");
    expect(menuClassLabel("plowhorse")).toBe("Bò cày");
    expect(menuClassLabel("puzzle")).toBe("Câu đố");
    expect(menuClassLabel("dog")).toBe("Chó");
    expect(menuClassLabel("unknown")).toBe("Chưa tính được");
  });

  it("mỗi phân loại có một màu badge khác nhau", () => {
    const classes = Object.values(MENU_CLASS_META).map((m) => m.badgeClass);
    expect(new Set(classes).size).toBe(5);
  });
});
