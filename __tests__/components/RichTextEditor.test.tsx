import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, jest } from "@jest/globals";
import {
  RichTextEditor,
  plainTextFromRichText,
  sanitizeRichText,
} from "@/components/task/RichTextEditor";

describe("RichTextEditor", () => {
  it("provides formatting and list controls", () => {
    render(
      <RichTextEditor
        value="Task text"
        onChange={jest.fn()}
        ariaLabel="Task name and formatting"
      />,
    );

    expect(screen.getByRole("textbox", { name: "Task name and formatting" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Bold" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Italic" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Bulleted list" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Numbered list" })).toBeInTheDocument();
  });

  it("sanitizes rich text and extracts plain text", () => {
    expect(sanitizeRichText("<b>Bold</b><script>alert(1)</script><ul><li>Item</li></ul>"))
      .toBe("<b>Bold</b><ul><li>Item</li></ul>");
    expect(plainTextFromRichText("<b>Bold</b><ul><li>Item</li></ul>")).toBe("Bold Item");
  });
});
