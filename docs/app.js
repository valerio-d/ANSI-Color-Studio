const ANSI_16_COLORS = [
  { code: 30, rgb: [0, 0, 0] },
  { code: 31, rgb: [128, 0, 0] },
  { code: 32, rgb: [0, 128, 0] },
  { code: 33, rgb: [128, 128, 0] },
  { code: 34, rgb: [0, 0, 128] },
  { code: 35, rgb: [128, 0, 128] },
  { code: 36, rgb: [0, 128, 128] },
  { code: 37, rgb: [192, 192, 192] },
  { code: 90, rgb: [128, 128, 128] },
  { code: 91, rgb: [255, 0, 0] },
  { code: 92, rgb: [0, 255, 0] },
  { code: 93, rgb: [255, 255, 0] },
  { code: 94, rgb: [0, 0, 255] },
  { code: 95, rgb: [255, 0, 255] },
  { code: 96, rgb: [0, 255, 255] },
  { code: 97, rgb: [255, 255, 255] },
];

const FLAGS = [
  { input: "bold", code: 1, css: { fontWeight: "bold" } },
  { input: "dim", code: 2, css: { opacity: "0.5" } },
  { input: "italic", code: 3, css: { fontStyle: "italic" } },
  { input: "underline", code: 4, decoration: "underline" },
  { input: "reverse", code: 7 },
  { input: "strike", code: 9, decoration: "line-through" },
];

const hexInput = document.querySelector(".hexInput input");
const rgbInputs = [...document.querySelectorAll(".rgbInput input")];
const colorPicker = document.querySelector("#colorPicker");
const textInput = document.querySelector('[name="textInput"]');
const preview = document.querySelector("#previewText");
const output = document.querySelector("#pythonOutput");
const includePrint = document.querySelector("#includePrint");
const copyHexButton = document.querySelector(".hexInput button");
let colorSource = "hex";

function fitTextToBox(element) {
  const container = element.parentElement;
  const containerStyle = getComputedStyle(container);
  const availableHeight = container.clientHeight
    - Number.parseFloat(containerStyle.paddingTop)
    - Number.parseFloat(containerStyle.paddingBottom);
  if (!availableHeight) return;

  const probe = element.cloneNode(false);
  probe.removeAttribute("id");
  probe.setAttribute("aria-hidden", "true");
  probe.textContent = element.textContent;
  Object.assign(probe.style, {
    position: "absolute",
    left: "-10000px",
    top: "0",
    visibility: "hidden",
    pointerEvents: "none",
    width: `${element.clientWidth}px`,
    transition: "none",
  });
  probe.style.removeProperty("font-size");
  container.append(probe);

  const maxFontSize = Number.parseFloat(getComputedStyle(probe).fontSize);
  if (!maxFontSize) {
    probe.remove();
    return;
  }

  let low = 1;
  let high = maxFontSize;
  probe.style.fontSize = `${high}px`;
  if (probe.scrollHeight > availableHeight) {
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const middle = (low + high) / 2;
      probe.style.fontSize = `${middle}px`;
      if (probe.scrollHeight <= availableHeight) low = middle;
      else high = middle;
    }
    element.style.fontSize = `${low}px`;
  } else {
    element.style.fontSize = `${maxFontSize}px`;
  }

  probe.remove();
}

function parseHex(value) {
  const match = value.trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!match) return null;

  const digits = match[1].length === 3
    ? [...match[1]].map((digit) => digit + digit).join("")
    : match[1];
  return [0, 2, 4].map((index) => Number.parseInt(digits.slice(index, index + 2), 16));
}

function isShorthandHex(value) {
  return /^#?[0-9a-f]{3}$/i.test(value.trim());
}

function formatHex([red, green, blue]) {
  return `#${[red, green, blue].map((value) => value.toString(16).padStart(2, "0")).join("")}`;
}

function parseRgb() {
  const values = rgbInputs.map((input) => input.value.trim());
  if (values.some((value) => !/^\d+$/.test(value))) return null;

  const rgb = values.map(Number);
  return rgb.every((value) => value >= 0 && value <= 255) ? rgb : null;
}

function roundHalfEven(value) {
  const lower = Math.floor(value);
  const fraction = value - lower;
  if (fraction < 0.5) return lower;
  if (fraction > 0.5) return lower + 1;
  return lower % 2 === 0 ? lower : lower + 1;
}

function rgbTo256([red, green, blue]) {
  if (red === green && green === blue) {
    if (red < 8) return 16;
    if (red > 248) return 231;
    return Math.trunc(((red - 8) / 247) * 24) + 232;
  }

  const small = [red, green, blue].map((value) => roundHalfEven((value / 255) * 5));
  return 16 + 36 * small[0] + 6 * small[1] + small[2];
}

function rgbTo16(rgb) {
  let closest = ANSI_16_COLORS[0];
  let smallestDistance = Number.POSITIVE_INFINITY;
  for (const candidate of ANSI_16_COLORS) {
    const distance = rgb.reduce(
      (sum, value, index) => sum + (value - candidate.rgb[index]) ** 2,
      0,
    );
    if (distance < smallestDistance) {
      smallestDistance = distance;
      closest = candidate;
    }
  }
  return closest;
}

function getAnsiColor(rgb, mode, target) {
  const colorType = target === "Background" ? 48 : 38;
  if (mode === "RGB") return `\x1b[${colorType};2;${rgb.join(";")}m`;
  if (mode === "256 ANSI") return `\x1b[${colorType};5;${rgbTo256(rgb)}m`;

  const color = rgbTo16(rgb);
  return `\x1b[${color.code + (target === "Background" ? 10 : 0)}m`;
}

function pythonString(value) {
  const quote = value.includes("'") && !value.includes('"') ? '"' : "'";
  let result = quote;
  for (const character of value) {
    if (character === "\\") result += "\\\\";
    else if (character === quote) result += `\\${quote}`;
    else if (character === "\n") result += "\\n";
    else if (character === "\r") result += "\\r";
    else if (character === "\t") result += "\\t";
    else {
      const codePoint = character.codePointAt(0);
      if (codePoint < 32 || codePoint === 127) {
        result += `\\x${codePoint.toString(16).padStart(2, "0")}`;
      } else {
        result += character;
      }
    }
  }
  return result + quote;
}

function getMode() {
  return document.querySelector('input[name="mode"]:checked')?.value ?? "RGB";
}

function getTarget() {
  return document.querySelector('input[name="target"]:checked')?.value ?? "Foreground";
}

function selectedFlags() {
  const selected = new Set(
    [...document.querySelectorAll('input[name="formatting"]:checked')].map((input) => input.value),
  );
  return FLAGS.filter((flag) => selected.has(flag.input));
}

function colorForMode(rgb, mode) {
  if (mode === "RGB") return formatHex(rgb);
  if (mode === "16 ANSI") return formatHex(rgbTo16(rgb).rgb);

  const code = rgbTo256(rgb);
  if (code < 232) {
    const value = code - 16;
    const levels = [0, 95, 135, 175, 215, 255];
    return formatHex([
      levels[Math.floor(value / 36)],
      levels[Math.floor((value % 36) / 6)],
      levels[value % 6],
    ]);
  }
  const gray = code === 231 ? 255 : code === 16 ? 0 : 8 + (code - 232) * 10;
  return formatHex([gray, gray, gray]);
}

function updateColorInputs(rgb) {
  const hex = formatHex(rgb);
  hexInput.value = hex;
  rgbInputs.forEach((input, index) => {
    input.value = String(rgb[index]);
  });
  colorPicker.value = hex;
}

function render() {
  const rgb = colorSource === "hex" ? parseHex(hexInput.value) : parseRgb();
  if (!rgb) {
    preview.textContent = textInput.value;
    preview.removeAttribute("style");
    fitTextToBox(preview);
    output.textContent = "Enter a valid 3- or 6-digit hex color, or RGB values from 0 to 255.";
    fitTextToBox(output);
    return;
  }

  const text = textInput.value;
  const mode = getMode();
  const target = getTarget();
  const flags = selectedFlags();
  const cssColor = colorForMode(rgb, mode);
  const styles = {};
  const defaultForeground = getComputedStyle(document.body).color;
  const defaultBackground = getComputedStyle(document.documentElement)
    .getPropertyValue("--darker").trim();

  if (target === "Foreground") styles.color = cssColor;
  else styles.backgroundColor = cssColor;

  const decorations = [];
  for (const flag of flags) {
    Object.assign(styles, flag.css);
    if (flag.decoration) decorations.push(flag.decoration);
  }
  if (decorations.length) styles.textDecoration = decorations.join(" ");

  if (flags.some((flag) => flag.input === "reverse")) {
    const foreground = styles.color ?? defaultForeground;
    const background = styles.backgroundColor ?? defaultBackground;
    styles.color = background;
    styles.backgroundColor = foreground;
  }

  preview.textContent = text || " ";
  preview.style.cssText = "";
  Object.assign(preview.style, styles);
  fitTextToBox(preview);

  let styledText = text;
  const colorSequence = getAnsiColor(rgb, mode, target);
  styledText = colorSequence + styledText;
  for (const flag of flags) styledText = `\x1b[${flag.code}m${styledText}`;
  styledText += "\x1b[0m";

  const literal = pythonString(styledText);
  output.textContent = includePrint.checked ? `print(${literal})` : literal;
  fitTextToBox(output);
}

hexInput.addEventListener("input", () => {
  colorSource = "hex";
  const rgb = parseHex(hexInput.value);
  if (rgb && !isShorthandHex(hexInput.value)) updateColorInputs(rgb);
  render();
});

hexInput.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" || !isShorthandHex(hexInput.value)) return;

  const rgb = parseHex(hexInput.value);
  if (rgb) {
    event.preventDefault();
    updateColorInputs(rgb);
    render();
  }
});

rgbInputs.forEach((input) => {
  input.addEventListener("input", () => {
    colorSource = "rgb";
    const rgb = parseRgb();
    if (rgb) updateColorInputs(rgb);
    render();
  });
});

colorPicker.addEventListener("input", () => {
  colorSource = "hex";
  const rgb = parseHex(colorPicker.value);
  if (rgb) updateColorInputs(rgb);
  render();
});

document.querySelectorAll('input[name="target"], input[name="mode"], input[name="formatting"]')
  .forEach((input) => input.addEventListener("change", render));
textInput.addEventListener("input", render);
includePrint.addEventListener("change", render);
const fitObserver = new ResizeObserver((entries) => {
  entries.forEach((entry) => fitTextToBox(entry.target.firstElementChild));
});
fitObserver.observe(preview.parentElement);
fitObserver.observe(output.parentElement);

copyHexButton.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(hexInput.value);
    copyHexButton.setAttribute("aria-label", "Hex color copied");
  } catch (error) {
    console.error("Could not copy the hex color to the clipboard.", error);
    copyHexButton.setAttribute("aria-label", "Could not copy hex color");
  }
});

const initialRgb = parseHex(hexInput.value);
if (initialRgb) updateColorInputs(initialRgb);
render();