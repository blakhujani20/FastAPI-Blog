const markdownTags = [
  "a", "blockquote", "br", "code", "del", "em", "h1", "h2", "h3", "h4",
  "h5", "h6", "hr", "li", "ol", "p", "pre", "s", "strong", "table",
  "tbody", "td", "th", "thead", "tr", "ul",
];
const linkProtocols = new Set(["https:", "http:", "mailto:"]);
let renderer;

async function loadRenderer() {
  const [{ default: markdownIt }, { default: sanitizer }] = await Promise.all([
    import("../vendor/markdown-it.min.js"),
    import("../vendor/dompurify.mjs"),
  ]);
  if (!sanitizer.isSupported) return null;

  const parser = markdownIt({ html: false, breaks: true });
  parser.renderer.rules.image = (tokens, index) =>
    parser.utils.escapeHtml(tokens[index].content);
  return { parser, sanitizer };
}

function sanitizeMarkdown({ parser, sanitizer }, source) {
  return sanitizer.sanitize(parser.render(source), {
    ALLOWED_TAGS: markdownTags,
    ALLOWED_ATTR: ["href", "start", "title"],
    ALLOW_ARIA_ATTR: false,
    ALLOW_DATA_ATTR: false,
    RETURN_DOM_FRAGMENT: true,
  });
}

export async function renderMarkdown(target, source) {
  const fallback = document.createTextNode(source);
  target.classList.remove("is-rendered");
  target.replaceChildren(fallback);
  if (!source) return;

  try {
    const tools = await (renderer ??= loadRenderer());
    if (!tools || target.firstChild !== fallback) return;

    const fragment = sanitizeMarkdown(tools, source);
    if (!fragment) return;

    for (const link of fragment.querySelectorAll("a[href]")) {
      try {
        const url = new URL(link.getAttribute("href"), document.baseURI);
        if (!linkProtocols.has(url.protocol)) link.removeAttribute("href");
      } catch {
        link.removeAttribute("href");
      }
    }
    target.replaceChildren(fragment);
    target.classList.add("is-rendered");
  } catch {
    // The escaped plain-text view remains usable when rendering is unavailable.
  }
}

export async function renderPostExcerpt(target, source) {
  if (!source) return;

  try {
    const tools = await (renderer ??= loadRenderer());
    if (!tools) return;

    const fragment = sanitizeMarkdown(tools, source);
    const text = fragment?.textContent.replace(/\s+/gu, " ").trim();
    if (!text) return;

    const characters = Array.from(text);
    target.textContent = characters.length > 240
      ? characters.slice(0, 239).join("") + "…"
      : text;
    target.hidden = false;
  } catch {
    // The post title remains available if the excerpt cannot be rendered.
  }
}

export function hydratePostExcerpts(container) {
  for (const source of container.querySelectorAll("template[data-post-excerpt]")) {
    renderPostExcerpt(source.previousElementSibling, source.content.textContent);
    source.remove();
  }
}
