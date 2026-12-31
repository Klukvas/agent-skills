// Line- and file-level detectors that need more than one regex: emoji as icons, coloured glow shadows,
// template accents, hover motion on cards and leftover placeholders.
import { lineCopy } from "./sources.mjs";

// Sparkle glyphs belong to the sparkles rule and are stripped first, so one glyph is never counted twice.
const SPARKLES = /[✨✦✧❇]️?/gu;
const EMOJI = "(?:\\p{Emoji_Presentation}|\\p{Extended_Pictographic}\\uFE0F)";
const HAS_EMOJI = new RegExp(EMOJI, "u");
const UI_TAG = "(?:h[1-6]|button|Button|a|Link|NavLink|nav|summary|label|th|[A-Z]\\w*(?:Title|Heading|Trigger|Item))";
const EMOJI_IN_MARKUP = [
  // <h2>🚀 Fast</h2>, <Button><span>📦</span> Send</Button>
  new RegExp(`<${UI_TAG}\\b.*>\\s*${EMOJI}|<${UI_TAG}\\b.*${EMOJI}\\s*</${UI_TAG}>`, "u"),
  // An element holding nothing but the emoji: <div className="text-3xl">📦</div>
  new RegExp(`>\\s*(?:${EMOJI}[\\u200D\\p{Extended_Pictographic}\\uFE0F]*)\\s*<\\/`, "u"),
  new RegExp(`\\b(icon|emoji|title|label|heading|cta|buttonText)["']?\\s*[:=]\\s*\\{?\\s*["'\`]\\s*${EMOJI}`, "u"),
  new RegExp(`^\\s*#{1,6}\\s+${EMOJI}`, "u"),
];
const STARTS_WITH_EMOJI = new RegExp(`^\\s*${EMOJI}`, "u");
const OPENING_UI_TAG = new RegExp(`<${UI_TAG}\\b`);
const ICON_KEY = /(title|heading|headline|button|btn|cta|nav|menu|feature|benefit|label|icon|emoji|tab)/i;
const CHAT_CONTEXT = /chat|reaction|sticker|emoji-?picker|(lang|language|locale)[-_]?(switch|picker|select)/i;
const CHAT_KEY = /chat|reaction|sticker|message(?!s\.)|reply|greeting|lang|locale|country|flag/i;
const FLAG_LINE = /\b(lang|language|locale|country|currency|dial)\w*\b|\b(set|change|switch)(lang|locale)\w*|\bcode\s*:/i;
const FLAGS = /\p{Regional_Indicator}/gu;
// "🇺🇦 UA" or "EN 🇬🇧": a short language switcher.
const LANG_CODE = "(?:UA|UK|EN|RU|PL|DE|FR|ES|IT|PT|CZ|Укр|УКР|Рус|РУС|Eng|ENG|Pol)";
const SHORT_SWITCH = new RegExp(
  `\\p{Regional_Indicator}{2}\\s*(?=${LANG_CODE}(?!\\p{L}))|(?<!\\p{L})(${LANG_CODE})\\s*\\p{Regional_Indicator}{2}`,
  "gu",
);
// <word> marks one timed word in a caption transcript: its content is speech, not interface.
const WORD_ELEMENT = /<word\b[^>]*>[^<]*(<\/word>)?/g;

const withoutExempt = (text) => {
  const plain = text.replace(SPARKLES, "").replace(WORD_ELEMENT, "").replace(SHORT_SWITCH, "$1");
  return FLAG_LINE.test(plain) ? plain.replace(FLAGS, "") : plain;
};

export function emojiIconLines(lines, path) {
  if (CHAT_CONTEXT.test(path)) return [];
  return lines.flatMap((raw, index) => {
    const text = withoutExempt(raw);
    if (!HAS_EMOJI.test(text) || /reaction|chatMessage/i.test(text)) return [];
    if (EMOJI_IN_MARKUP.some((pattern) => pattern.test(text))) return [index];
    // Text on its own line inside a heading or button that opened just above.
    const isWrappedChild =
      STARTS_WITH_EMOJI.test(text) && lines.slice(Math.max(0, index - 2), index).some((line) => OPENING_UI_TAG.test(line));
    return isWrappedChild ? [index] : [];
  });
}

// Copy catalogs: the key says whether the string labels a piece of interface. Source files are handled by lines.
export const isEmojiCopy = (text, key) =>
  key !== undefined && ICON_KEY.test(key) && !CHAT_KEY.test(key) && STARTS_WITH_EMOJI.test(text.replace(SPARKLES, ""));

// The line that opened the tag an attribute on `index` belongs to, joined with the attribute lines.
function owningTag(lines, index) {
  for (let start = index; start >= Math.max(0, index - 8); start -= 1) {
    if (/<[A-Za-z]/.test(lines[start])) return lines.slice(start, index + 1).join(" ");
  }
  return lines[index];
}

const TEMPLATE_BG = /(?<![\w:-])bg-(indigo|violet)-(500|600)(?![\w/-])/;
export function templateAccentButtons(lines) {
  return lines.flatMap((text, index) => {
    if (!TEMPLATE_BG.test(text)) return [];
    const tag = owningTag(lines, index);
    const isButton =
      /<(button|\w*Button)\b|\bbtn\b|buttonVariants|type=["']submit/.test(tag) ||
      (/<(a|Link)\b/.test(tag) && /\brounded/.test(tag) && /\bpx-\d/.test(tag));
    return isButton ? [index] : [];
  });
}

export const TEMPLATE_HEX = /^["']?#(4f46e5|6366f1|7c3aed|8b5cf6)\b/i;

function splitTopLevel(value) {
  return value.split(/,(?![^()]*\))/);
}

// Fainter than this a tint reads as a neutral haze, not a glow.
const MIN_GLOW_ALPHA = 0.1;
const ALPHA_PATTERNS = [
  /\/\s*([\d.]+%?)\s*\)/,
  /(?:rgb|hsl)a?\(\s*[^,()]+,[^,()]+,[^,()]+,\s*([\d.]+%?)\s*\)/i,
  /rgba?\(\s*var\([^)]*\)\s*,\s*([\d.]+%?)\s*\)/i,
];

function alphaOf(layer) {
  const hex = layer.match(/#([0-9a-f]{8}|[0-9a-f]{4})\b/i)?.[1];
  if (hex) return parseInt(hex.length === 4 ? hex[3].repeat(2) : hex.slice(6), 16) / 255;
  const mixed = layer.match(/color-mix\(.*?\s([\d.]+)%\s*,\s*transparent/i)?.[1];
  if (mixed) return Number(mixed) / 100;
  const raw = ALPHA_PATTERNS.map((pattern) => layer.match(pattern)?.[1]).find(Boolean);
  if (!raw) return 1;
  return raw.endsWith("%") ? parseFloat(raw) / 100 : Number(raw);
}

function isColoured(layer) {
  if (alphaOf(layer) < MIN_GLOW_ALPHA) return false;
  const variable = layer.match(/var\(\s*--([\w-]+)/);
  if (variable) return /primary|accent|brand|glow/i.test(variable[1]) && !/foreground|neutral/i.test(variable[1]);
  const hex = layer.match(/#([0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b/i)?.[1];
  if (hex) {
    const full = hex.length < 6 ? [...hex].map((c) => c + c).join("") : hex;
    return isChromatic([0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)));
  }
  const rgb = layer.match(/rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i);
  if (rgb) return isChromatic(rgb.slice(1, 4).map(Number));
  const hsl = layer.match(/hsla?\(\s*[\d.]+(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%/i);
  if (hsl) return Number(hsl[1]) >= 30 && Number(hsl[2]) >= 20 && Number(hsl[2]) <= 90;
  const oklch = layer.match(/oklch\(\s*[\d.]+%?\s+([\d.]+)/i);
  return oklch ? Number(oklch[1]) >= 0.06 : false;
}

// Slate and near-black shadows are tinted neutrals, not glows.
const isChromatic = (channels) => Math.max(...channels) >= 60 && Math.max(...channels) - Math.min(...channels) >= 40;

function isGlowLayer(layer) {
  const lengths = layer
    .replace(/[a-z-]+\([^()]*(\([^()]*\))?[^()]*\)|#[0-9a-f]+\b/gi, " ")
    .match(/(?<![\w.])-?(\d*\.)?\d+(px|rem|em)?(?![\w.%])/g);
  if (!lengths || lengths.length < 3) return false;
  const [x, y, blur] = lengths.map((length) => parseFloat(length) * (/r?em$/.test(length) ? 16 : 1));
  return x === 0 && y === 0 && blur >= 10 && isColoured(layer);
}

export function glowShadowLines(lines) {
  return lines.flatMap((text, index) => {
    const start = text.match(/(?:box-shadow|boxShadow|--shadow[\w-]*)["']?\s*:\s*|(?<![\w-])shadow-\[/);
    if (!start) return [];
    let value = text.slice(start.index + start[0].length);
    if (start[0] === "shadow-[") value = value.split("]")[0].replaceAll("_", " ");
    else if (/^\s*["'`]/.test(value)) value = value.trim().slice(1).split(/["'`]/)[0];
    else {
      for (let next = index + 1; !/[;}]/.test(value) && next < Math.min(lines.length, index + 6); next += 1) {
        value += ` ${lines[next].trim()}`;
      }
      value = value.split(/[;}]/)[0];
    }
    return splitTopLevel(value).some(isGlowLayer) ? [index] : [];
  });
}

const hoverGrows = (text) =>
  [...text.matchAll(/(?<![\w-])(?:group-)?hover:scale-(\d+|\[[\d.]+\])/g)].some(([, value]) =>
    value.startsWith("[") ? parseFloat(value.slice(1)) > 1 : Number(value) > 100,
  );

const cssGrows = (block) =>
  [...block.matchAll(/(?:scale(?:3d)?\(\s*|\bscale:\s*)(\d*\.?\d+)/g)].some(([, value]) => Number(value) > 1);

const isImageTag = (tag) => {
  const opened = [...tag.slice(0, tag.lastIndexOf("hover:scale-")).matchAll(/<([A-Za-z][\w.]*)/g)];
  return /^(motion\.)?(img|Image)$/.test(opened.at(-1)?.[1] ?? "");
};

export function cardZoomLines(lines, path) {
  const isCss = /\.(css|scss|sass|less)$/.test(path);
  return lines.flatMap((text, index) => {
    if (isCss) {
      const isCardHover = /card[\w-]*:hover/i.test(text) && !/\bimg\b/.test(text);
      return isCardHover && cssGrows(lines.slice(index, index + 6).join(" ").split("}")[0]) ? [index] : [];
    }
    if (!hoverGrows(text)) return [];
    const tag = owningTag(lines, index);
    const isCard = /<\w*Card\b|\b[\w-]*card\b|\brounded-(card|xl|2xl|3xl)\b/i.test(tag) && !/<(button|Button)\b/.test(tag);
    return isCard && !isImageTag(tag) ? [index] : [];
  });
}

// Leftover placeholders. Only what a visitor reads counts: text between tags and string literals in source,
// values in copy catalogs. Input hints and masks, log lines and string replacement are not visible copy.
const CURRENCY = "[$€£₴₽]";
const PLACEHOLDER_PATTERNS = [
  /\blorem\s+ipsum\b/i,
  /(?<![\p{L}\p{N}_.\-/])(TBD|TODO)(?![\p{L}\p{N}_\-/])/u,
  // [Name], [Studio name], [Your city], [NEED: price]. Not route segments, indexing or Markdown links.
  /(?<![\w/.\]])\[(?!object )(?:NEED:[^\]]*|(?:Your|Insert|Add|Enter) [^\]]{1,40}|[A-Z][a-z]+ (?:name|company|city|date|email|phone|price|address|amount)|(?:Name|Company|City|Date|Email|Phone|Price|Address|Amount|Brand|Product)(?: name)?|(?:Ваш|Вставьте|Вставте|Название|Назва|Имя|Ім['’]я)[^\]]{0,30})\](?![(.\w[])/u,
  new RegExp(`${CURRENCY}\\s?(?:X{1,4}(?![\\p{L}\\p{N}])|\\?{2,3}|_{2,})`, "u"),
  new RegExp(`(?<![\\p{L}\\p{N}])(?:X{2,4}|\\?{2,3}|_{2,})\\s?(?:${CURRENCY}|zł|грн|руб|USD\\b|EUR\\b|UAH\\b)`, "u"),
  new RegExp(`(?<!(?:[\\d}]|%[sd])\\s?)${CURRENCY}\\s?\\/\\s?(?:mo\\b|month|year|yr\\b|міс|мес)`, "u"),
  /(?<!\d)000[-–]000(?!\d)|\(000\)\s?000|\+\d{1,3}[\s-]?\(?000\)?[\s-]?000/,
];
const hasPlaceholder = (text) => PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(text));

const HINT_KEY = /placeholder|mask|pattern|format|example|sample/i;
export const isPlaceholderCopy = (text, key) => key !== undefined && !HINT_KEY.test(key) && hasPlaceholder(text);

const HINT_VALUE =
  /\b[\w-]*(placeholder|mask|pattern|format)[\w-]*["']?\s*[=:]\s*(\{[^{}]*(\{[^{}]*\})?[^{}]*\}|"[^"]*"|'[^']*'|`[^`]*`)/gi;
const NOT_SHOWN = /\bconsole\.\w+|\b(logger|log)\.\w+\(|Error\(|\.(replace|replaceAll|split|includes|indexOf|match)\(/;
const MARKUP_FILE = /\.([jt]sx|vue|svelte|astro|html?|mdx)$/;
const BARE_TEXT = /^[^<>{}=;()"'`]*$/;
// In a plain HTML page nothing fills {name}; in JSX, templates and catalogs it is interpolation.
const UNFILLED = /(?<![{$%#\\])\{[A-Za-z_][\w. ]{0,30}\}(?!\})/;

// A path or snippet shown as code names its variable on purpose.
const CODE_SAMPLE = /<(code|pre|kbd)\b[^>]*>.*?<\/\1>/gi;

function unfilledLines(lines) {
  let isCode = false;
  return lines.flatMap((line, index) => {
    let text = line.replace(CODE_SAMPLE, " ").replace(/<(script|style)\b.*?<\/\1>/gi, " ");
    if (isCode) {
      if (!/<\/(script|style)>/i.test(text)) return [];
      text = text.replace(/^.*?<\/(script|style)>/i, "");
      isCode = false;
    }
    if (/<(script|style)\b/i.test(text)) {
      text = text.replace(/<(script|style)\b.*$/i, "");
      isCode = true;
    }
    const shown = text.replace(/\{\{.*?\}\}|\{%.*?%\}|<[^>]*>/g, " ");
    // A tag left open on this line: its attributes are not page text.
    return UNFILLED.test(shown.split("<")[0]) && !/^\s*[\w-]+=/.test(shown) ? [index] : [];
  });
}

export function placeholderLines(lines, path) {
  if (/\.(css|scss|sass|less)$/.test(path)) return [];
  const isMarkup = MARKUP_FILE.test(path);
  const found = lines.flatMap((raw, index) => {
    if (NOT_SHOWN.test(raw)) return [];
    const line = raw.replace(HINT_VALUE, " ");
    const shown = lineCopy(line);
    if (isMarkup && BARE_TEXT.test(line)) shown.push(line.trim());
    return shown.some(hasPlaceholder) ? [index] : [];
  });
  const unfilled = /\.html?$/.test(path) ? unfilledLines(lines) : [];
  return [...new Set([...found, ...unfilled])];
}
