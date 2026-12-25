const SKIP_TAGS = new Set([
  "script",
  "style",
  "noscript",
  "template",
  "svg",
  "math",
]);

function isHidden(el: Element): boolean {
  const style = getComputedStyle(el);
  return style.display === "none" || style.visibility === "hidden";
}

function isBlockLike(el: Element): boolean {
  const display = getComputedStyle(el).display;
  return (
    display === "block" ||
    display === "flex" ||
    display === "grid" ||
    display === "list-item" ||
    display === "flow-root" ||
    display.startsWith("table")
  );
}

function walk(node: Node, parts: string[]): void {
  if (node.nodeType === Node.TEXT_NODE) {
    parts.push(node.textContent ?? "");
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return;

  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();
  if (SKIP_TAGS.has(tag)) return;
  if (el.hasAttribute("data-ft-live")) return;
  if (isHidden(el)) return;

  if (tag === "br") {
    parts.push("\n");
    return;
  }

  const block = isBlockLike(el);
  if (block) parts.push("\n");

  for (const child of el.childNodes) {
    walk(child, parts);
  }

  if (block) parts.push("\n");
}

function normalize(raw: string): string {
  return raw
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length > 0)
    .join("\n");
}

/** Collect visible text from the light DOM for token counting. Client-only. */
export function collectVisibleText(root: HTMLElement): string {
  const parts: string[] = [];
  for (const child of root.childNodes) {
    walk(child, parts);
  }
  return normalize(parts.join(""));
}