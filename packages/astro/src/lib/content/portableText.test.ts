import { describe, expect, it } from "vitest";
import { groupPortableText } from "./portableText";

describe("groupPortableText", () => {
  it("breaks images out of prose", () => {
    const groups = groupPortableText([
      { _type: "block", style: "normal" },
      { _type: "image" },
      { _type: "buttonGroup" },
    ]);

    expect(groups).toEqual([
      { kind: "prose", nodes: [{ _type: "block", style: "normal" }] },
      { kind: "breakout", node: { _type: "image" } },
      { kind: "prose", nodes: [{ _type: "buttonGroup" }] },
    ]);
  });

  it("splits prose around breakout blocks", () => {
    const groups = groupPortableText([
      { _type: "block", style: "normal" },
      { _type: "accordion" },
      { _type: "cta" },
      { _type: "table" },
      { _type: "textBoxes" },
      { _type: "todayBlock" },
      { _type: "eventsList" },
      { _type: "youtubeVideo" },
      { _type: "block", style: "normal" },
    ]);

    expect(groups).toEqual([
      { kind: "prose", nodes: [{ _type: "block", style: "normal" }] },
      { kind: "breakout", node: { _type: "accordion" } },
      { kind: "breakout", node: { _type: "cta" } },
      { kind: "breakout", node: { _type: "table" } },
      { kind: "breakout", node: { _type: "textBoxes" } },
      { kind: "breakout", node: { _type: "todayBlock" } },
      { kind: "breakout", node: { _type: "eventsList" } },
      { kind: "breakout", node: { _type: "youtubeVideo" } },
      { kind: "prose", nodes: [{ _type: "block", style: "normal" }] },
    ]);
  });

  it("ignores non-object values", () => {
    expect(groupPortableText([null, "not a block", { _type: "calendarBlock" }])).toEqual([
      { kind: "breakout", node: { _type: "calendarBlock" } },
    ]);
  });
});
