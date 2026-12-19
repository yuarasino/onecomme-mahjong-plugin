import { describe, expect, test } from "vitest"
import { splitHtml } from "../../src/utils/splitHtml.ts"

describe("splitHtml", () => {
  test.each([
    ["plain", [{ type: "text", value: "plain" }]],
    [
      "a<span>1m</span>b",
      [
        { type: "text", value: "a" },
        { type: "tag", value: "<span>1m</span>" },
        { type: "text", value: "b" },
      ],
    ],
    [
      `<span title="a>b">1m</span>x`,
      [
        { type: "tag", value: `<span title="a>b">1m</span>` },
        { type: "text", value: "x" },
      ],
    ],
    [
      `<a data-x='c>d'>東</a>南`,
      [
        { type: "tag", value: `<a data-x='c>d'>東</a>` },
        { type: "text", value: "南" },
      ],
    ],
    [
      `<img src="foo>bar.jpg">1m`,
      [
        { type: "tag", value: `<img src="foo>bar.jpg">` },
        { type: "text", value: "1m" },
      ],
    ],
    [
      "<br/>2p",
      [
        { type: "tag", value: "<br/>" },
        { type: "text", value: "2p" },
      ],
    ],
    [
      "<!-- 1m -->南",
      [
        { type: "tag", value: "<!-- 1m -->" },
        { type: "text", value: "南" },
      ],
    ],
    ["<span>1m", [{ type: "tag", value: "<span>1m" }]],
    [
      "<div><div>1m</div>2p</div>3s",
      [
        { type: "tag", value: "<div><div>1m</div>2p</div>" },
        { type: "text", value: "3s" },
      ],
    ],
    ["a<b", [{ type: "text", value: "a<b" }]],
    ["", []],
  ])("分割できる: %s", (input, expected) => {
    expect(splitHtml(input)).toEqual(expected)
  })
})
