"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { AlignLeft, Bold, Italic, List, ListOrdered, Redo2, Undo2, Underline } from "lucide-react";

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
}

const TOOL_BUTTON_STYLE = {
  width: "32px",
  height: "32px",
  borderRadius: "6px",
  color: "var(--color-text-secondary)",
  backgroundColor: "var(--color-bg-app)",
  border: "1px solid var(--color-border-default)",
};

export function sanitizeRichText(value: string): string {
  if (!value) return "";
  if (typeof document === "undefined") return value.replace(/<[^>]*>/g, "");

  const template = document.createElement("template");
  template.innerHTML = value;
  template.content.querySelectorAll("*").forEach((element) => {
    if (["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED"].includes(element.tagName)) {
      element.remove();
      return;
    }
    if (!["P", "DIV", "BR", "B", "STRONG", "I", "EM", "U", "UL", "OL", "LI", "SPAN", "FONT"].includes(element.tagName)) {
      element.replaceWith(...element.childNodes);
      return;
    }
    Array.from(element.attributes).forEach((attribute) => {
      if (element.tagName === "FONT" && ["face", "color", "size"].includes(attribute.name.toLowerCase())) return;
      if (element.tagName === "SPAN" && attribute.name.toLowerCase() === "style") {
        const allowedValues = Array.from(element.style)
          .filter((property) =>
          ["font-family", "font-size", "color", "text-decoration", "font-weight", "font-style", "text-align"].includes(property),
          )
          .map((property) => [property, element.style.getPropertyValue(property)] as const);
        element.removeAttribute("style");
        allowedValues.forEach(([property, value]) => {
          if (value) element.style.setProperty(property, value);
        });
        return;
      }
      element.removeAttribute(attribute.name);
    });
    if (element.tagName === "SPAN" || element.tagName === "FONT") {
      element.removeAttribute("style");
    }
  });
  return template.innerHTML;
}

export function plainTextFromRichText(value: string): string {
  if (typeof document === "undefined") return value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  const container = document.createElement("div");
  container.innerHTML = sanitizeRichText(value)
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<(p|div|li|ul|ol)(?:\s[^>]*)?>/gi, " ")
    .replace(/<\/(p|div|li|ul|ol)>/gi, " ");
  return (container.textContent ?? "").replace(/\s+/g, " ").trim();
}

export function RichTextEditor({
  value,
  onChange,
  placeholder = "Task name...",
  ariaLabel = "Task description",
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || editor.innerHTML === value) return;
    editor.innerHTML = sanitizeRichText(value);
  }, [value]);

  const runCommand = (command: string, commandValue?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, commandValue);
    if (editorRef.current) onChange(sanitizeRichText(editorRef.current.innerHTML));
  };

  const ToolButton = ({
    label,
    command,
    commandValue,
    icon,
  }: {
    label: string;
    command: string;
    commandValue?: string;
    icon: ReactNode;
  }) => (
    <button
      type="button"
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => runCommand(command, commandValue)}
      aria-label={label}
      title={label}
      className="flex items-center justify-center transition-colors hover:border-[var(--color-primary)]"
      style={TOOL_BUTTON_STYLE}
    >
      {icon}
    </button>
  );

  return (
    <div
      className="overflow-hidden rounded-card"
      style={{
        border: "1.5px solid var(--color-border-default)",
        backgroundColor: "var(--color-bg-card)",
      }}
    >
      <div
        className="flex flex-wrap items-center gap-1 px-2 py-2"
        style={{ borderBottom: "1px solid var(--color-border-default)", backgroundColor: "var(--color-bg-app)" }}
      >
        <select
          aria-label="Font"
          defaultValue=""
          onMouseDown={(event) => event.preventDefault()}
          onChange={(event) => runCommand("fontName", event.target.value)}
          className="h-8 rounded-md px-2"
          style={{ ...TOOL_BUTTON_STYLE, width: "112px", backgroundColor: "var(--color-bg-app)" }}
        >
          <option value="">Font</option>
          <option value="Arial">Arial</option>
          <option value="Georgia">Georgia</option>
          <option value="Trebuchet MS">Trebuchet MS</option>
          <option value="Verdana">Verdana</option>
          <option value="Courier New">Courier New</option>
        </select>
        <select
          aria-label="Font size"
          defaultValue=""
          onMouseDown={(event) => event.preventDefault()}
          onChange={(event) => runCommand("fontSize", event.target.value)}
          className="h-8 rounded-md px-2"
          style={{ ...TOOL_BUTTON_STYLE, width: "82px", backgroundColor: "var(--color-bg-app)" }}
        >
          <option value="">Size</option>
          <option value="2">Small</option>
          <option value="3">Normal</option>
          <option value="5">Large</option>
          <option value="7">Huge</option>
        </select>
        <ToolButton label="Bold" command="bold" icon={<Bold size={16} />} />
        <ToolButton label="Italic" command="italic" icon={<Italic size={16} />} />
        <ToolButton label="Underline" command="underline" icon={<Underline size={16} />} />
        <ToolButton label="Bulleted list" command="insertUnorderedList" icon={<List size={16} />} />
        <ToolButton label="Numbered list" command="insertOrderedList" icon={<ListOrdered size={16} />} />
        <ToolButton label="Align left" command="justifyLeft" icon={<AlignLeft size={16} />} />
        <ToolButton label="Undo" command="undo" icon={<Undo2 size={16} />} />
        <ToolButton label="Redo" command="redo" icon={<Redo2 size={16} />} />
      </div>
      <div
        ref={editorRef}
        role="textbox"
        aria-label={ariaLabel}
        aria-multiline="true"
        contentEditable
        suppressContentEditableWarning
        data-placeholder={placeholder}
        onInput={(event) => onChange(sanitizeRichText(event.currentTarget.innerHTML))}
        className="auth-input min-h-24 w-full resize-y overflow-y-auto px-3 py-3 leading-relaxed outline-none"
        style={{ border: "0", borderRadius: "0", backgroundColor: "var(--color-bg-card)" }}
      />
    </div>
  );
}
