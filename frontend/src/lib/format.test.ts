import { formatPrice } from "./format";

describe("formatPrice", () => {
  it("formats rupees with Indian grouping", () => {
    expect(formatPrice(149950.5)).toBe("₹1,49,950.50");
    expect(formatPrice(800)).toBe("₹800");
  });

  it("calls a zero price free", () => {
    expect(formatPrice(0)).toBe("Free");
  });
});
