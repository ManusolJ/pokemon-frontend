import { Marked, Renderer, Tokens } from 'marked';

/**
 * Team pages already use h1 and h2, so a write-up's headings start at h3. `#` and `##` both map
 * there: most people reach for `##`, and it should look like a heading, not bold body text.
 */
const TOP_HEADING_LEVEL = 3;

const markdown = new Marked({
  gfm: true,
  breaks: true,
  async: false,
  renderer: {
    // Raw HTML is shown as typed, never rendered.
    html({ text }: Tokens.HTML | Tokens.Tag): string {
      return escapeHtml(text);
    },
    heading({ tokens, depth }: Tokens.Heading): string {
      const level = Math.min(Math.max(depth + 1, TOP_HEADING_LEVEL), 6);
      return `<h${level}>${this.parser.parseInline(tokens)}</h${level}>\n`;
    },
    link(token: Tokens.Link): string {
      return Renderer.prototype.link
        .call(this, token)
        .replace('<a ', '<a target="_blank" rel="nofollow ugc noopener noreferrer" ');
    },
    // Images by other users would load from any host, so they become plain links.
    image({ href, text }: Tokens.Image): string {
      return `<a href="${escapeHtml(href)}" target="_blank" rel="nofollow ugc noopener noreferrer">${escapeHtml(text || href)}</a>`;
    },
  },
});

/**
 * Markdown to HTML for user-written text. The result still goes through Angular's sanitizer when
 * bound with `[innerHTML]`, which drops script URLs and any element outside its allowlist.
 */
export function renderMarkdown(text: string): string {
  return markdown.parse(text) as string;
}

/** The prose a reader sees, without headings, for previews and meta descriptions. */
export function markdownToPlainText(text: string): string {
  return text
    .replace(/^\s{0,3}#{1,6}\s.*$/gm, '')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}(>|[-*+]|\d+[.)])\s+/gm, '')
    .replace(/(\*\*|__|\*|_|~~|`)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
