import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SearchFilters } from "./SearchFilters";

describe("SearchFilters", () => {
  it("applies the entered filters", async () => {
    const onSearch = vi.fn();
    render(<SearchFilters onSearch={onSearch} />);

    await userEvent.type(screen.getByLabelText("Event name"), "rock");
    await userEvent.selectOptions(screen.getByLabelText("Category"), "concert");
    await userEvent.type(screen.getByLabelText("Max price (₹)"), "2000");
    await userEvent.click(screen.getByRole("button", { name: "Search" }));

    expect(onSearch).toHaveBeenLastCalledWith({
      name: "rock",
      venue: "",
      category: "concert",
      from: "",
      to: "",
      minPrice: "",
      maxPrice: "2000",
    });
  });

  it("clears every filter", async () => {
    const onSearch = vi.fn();
    render(<SearchFilters onSearch={onSearch} />);
    await userEvent.type(screen.getByLabelText("Event name"), "rock");

    await userEvent.click(screen.getByRole("button", { name: "Clear filters" }));

    expect(screen.getByLabelText("Event name")).toHaveValue("");
    expect(onSearch).toHaveBeenLastCalledWith({
      name: "",
      venue: "",
      category: "",
      from: "",
      to: "",
      minPrice: "",
      maxPrice: "",
    });
  });
});
