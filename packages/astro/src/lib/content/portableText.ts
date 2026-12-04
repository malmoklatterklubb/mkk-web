export type PortableContentNode = Record<string, unknown>;

export type PortableContentGroup =
  | { kind: "prose"; nodes: PortableContentNode[] }
  | { kind: "breakout"; node: PortableContentNode };

const breakoutTypes = new Set([
  "accordion",
  "calendarBlock",
  "cta",
  "eventsList",
  "image",
  "mediaBlock",
  "newsList",
  "todayBlock",
  "table",
  "textBoxes",
  "youtubeVideo",
]);

function isRecord(value: unknown): value is PortableContentNode {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function groupPortableText(value: unknown): PortableContentGroup[] {
  const content = Array.isArray(value) ? value.filter(isRecord) : [];
  const groups: PortableContentGroup[] = [];
  let proseNodes: PortableContentNode[] = [];

  const flushProse = () => {
    if (proseNodes.length === 0) return;
    groups.push({ kind: "prose", nodes: proseNodes });
    proseNodes = [];
  };

  for (const node of content) {
    if (typeof node._type === "string" && breakoutTypes.has(node._type)) {
      flushProse();
      groups.push({ kind: "breakout", node });
    } else {
      proseNodes.push(node);
    }
  }

  flushProse();
  return groups;
}
