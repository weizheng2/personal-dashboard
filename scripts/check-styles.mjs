// Part of `npm run lint`: every hue can be read on, and sizes, corners, speeds and small controls have a name.
import { globSync, readFileSync } from 'node:fs';

const MIN_CONTRAST = 4.5;
const problems = [];

const styles = readFileSync('src/styles.css', 'utf8');
const families = styles.matchAll(/\[data-accent='(\w+)'\] \{([^}]*--tone-1:[^}]*)\}/g);
let count = 0;
for (const [, name, body] of families) {
  for (const tone of [1, 2, 3, 4]) {
    const [back, text] = [`--tone-${tone}`, `--on-tone-${tone}`].map((key) => bothOf(body, key));
    for (const [index, mode] of ['light', 'dark'].entries()) {
      count++;
      const ratio = contrast(back[index], text[index]);
      if (ratio < MIN_CONTRAST) {
        problems.push(`${name}: text on --tone-${tone} in ${mode} has ${ratio.toFixed(2)} to 1`);
      }
    }
  }
}
if (count === 0) problems.push('No colour families found in src/styles.css');

const TYPED = [
  [/^\s*font-size: [\d.]+(rem|px|em)/, 'a --text size'],
  [/^\s*border-radius: [\d.]+(rem|px)/, 'a --radius'],
  [/^\s*((min-)?height|--control-height): (2|2\.25)rem;/, '--control-tiny or --control-small'],
  [/^\s*(transition|animation)[\w-]*: .*?\b[\d.]+m?s\b/, 'a --speed'],
];
for (const file of globSync('src/**/*.css')) {
  for (const [index, line] of readFileSync(file, 'utf8').split('\n').entries()) {
    if (line.includes('!important')) continue;
    for (const [pattern, name] of TYPED) {
      if (pattern.test(line))
        problems.push(`${file}:${index + 1} should use ${name}: ${line.trim()}`);
    }
  }
}

if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}

/** The value in light and in dark. */
function bothOf(body, key) {
  const value = body.match(new RegExp(`${key}: ([^;]+);`))[1];
  const colours = value.match(/#[0-9a-f]{6}/g);
  return [colours[0], colours.at(-1)];
}

/** As WCAG measures it. */
function contrast(first, second) {
  const [dark, light] = [luminance(first), luminance(second)].sort((a, b) => a - b);
  return (light + 0.05) / (dark + 0.05);
}

function luminance(colour) {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const part = parseInt(colour.slice(start, start + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
