#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";

function buildDurationSVG(markdown) {
  // living on the edge, use Node.js 27 for Math.sumPrecise and Temporal :)

  const minutes = Math.sumPrecise(
    markdown
      .matchAll(/\b(\d+)m(?=\s*[,|)])(?!\) Timeboxed Discussions)/g)
      .map((m) => parseInt(m[1], 10)),
  );

  const duration = Temporal.Duration.from({ minutes }).round({
    largestUnit: "hours",
  });

  return `\
<svg version="1.1" width="80" height="20" xmlns="http://www.w3.org/2000/svg">
    <style>
        text {
            paint-order: stroke;
            stroke-width: 2px;
            stroke: white;
            font-family: -apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans",Helvetica,Arial,sans-serif,"Apple Color Emoji","Segoe UI Emoji"
        }
        @media (prefers-color-scheme: dark) {
            text {
                fill: white;
                stroke: none;
            }
        }
    </style>
    <text x="0" y="19" font-family="sans-serif">${duration.hours}h ${duration.minutes}m</text>
</svg>
`;
}

const outDir = process.argv[2];
if (!outDir) {
  console.error(
    "Usage: node scripts/scheduled-duration.mjs <output directory>",
  );
  process.exit(2);
}

const root = path.join(import.meta.dirname, "..");

function readdirFilter(dir, regexp) {
  return fs.readdirSync(dir).filter((name) => regexp.test(name));
}

let count = 0;
for (const year of readdirFilter(root, /^\d{4}$/)) {
  for (const file of readdirFilter(path.join(root, year), /^\d{2}\.md$/)) {
    const markdown = fs.readFileSync(path.join(root, year, file), "utf8");
    if (!markdown.includes("Total duration of scheduled discussions")) continue;

    const svgPath = path.join(outDir, year, file.replace(/\.md$/, ".svg"));
    fs.mkdirSync(path.dirname(svgPath), { recursive: true });
    fs.writeFileSync(svgPath, buildDurationSVG(markdown));
    count++;
  }
}

console.log(`Wrote ${count} images to ${outDir}`);
