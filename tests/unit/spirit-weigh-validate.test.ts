import { describe, expect, it } from "vitest";
import { maxBottleGrams, validateSpiritDraft } from "@/features/spirit-weigh/validate";

const red = { tareG: 520, bottleMl: 750, densityGMl: 0.99 };

describe("validateSpiritDraft", () => {
  it("gram tối đa = vỏ + chai đầy + 5%", () => {
    expect(maxBottleGrams(red)).toBeCloseTo(1299.6, 1);
  });
  it("số chai chưa mở bỏ trống → thiếu", () => {
    expect(validateSpiritDraft(red, "", [])).toEqual({ kind: "sealedMissing" });
  });
  it("gõ 0 là hợp lệ", () => {
    expect(validateSpiritDraft(red, "0", [])).toBeNull();
  });
  it("không nhận số chai âm hoặc lẻ", () => {
    expect(validateSpiritDraft(red, "-1", [])).toEqual({ kind: "sealedMissing" });
    expect(validateSpiritDraft(red, "1.5", [])).toEqual({ kind: "sealedMissing" });
  });
  it("chai mở chưa nhập gram → thiếu", () => {
    expect(validateSpiritDraft(red, "1", [""])).toEqual({ kind: "weightMissing" });
  });
  it("gram nhẹ hơn vỏ hoặc nặng hơn chai đầy → ngoài khoảng, nêu cả khoảng hợp lệ", () => {
    expect(validateSpiritDraft(red, "0", ["400"])).toMatchObject({ kind: "weightOutOfRange", min: 520 });
    expect(validateSpiritDraft(red, "0", ["1500"])).toMatchObject({ kind: "weightOutOfRange", max: 1299.6 });
  });
  it("gram hợp lệ (916 g) qua", () => {
    expect(validateSpiritDraft(red, "1", ["916"])).toBeNull();
  });
});
