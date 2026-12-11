import { markdownToPlainText, renderMarkdown } from './markdown.util';

describe('renderMarkdown', () => {
  it('renders the usual Markdown', () => {
    const html = renderMarkdown('**Fake Out** then _Parting Shot_\n\n- one\n- two');

    expect(html).toContain('<strong>Fake Out</strong>');
    expect(html).toContain('<em>Parting Shot</em>');
    expect(html).toContain('<li>one</li>');
  });

  it('starts headings at h3, below the page and section headings', () => {
    expect(renderMarkdown('# Game plan')).toContain('<h3>Game plan</h3>');
    expect(renderMarkdown('## Leads')).toContain('<h3>Leads</h3>');
    expect(renderMarkdown('### Vs Trick Room')).toContain('<h4>Vs Trick Room</h4>');
    expect(renderMarkdown('###### Deep')).toContain('<h6>Deep</h6>');
  });

  it('shows raw HTML as text instead of rendering it', () => {
    const html = renderMarkdown('<script>alert(1)</script>\n\nHi <b onclick="x()">there</b>');

    expect(html).not.toContain('<script');
    expect(html).not.toContain('<b ');
    expect(html).toContain('&lt;script&gt;');
  });

  it('opens links in a new tab without passing on ranking or the opener', () => {
    const html = renderMarkdown('[Replay](https://replay.pokemonshowdown.com/gen9vgc-1)');

    expect(html).toContain('href="https://replay.pokemonshowdown.com/gen9vgc-1"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="nofollow ugc noopener noreferrer"');
  });

  it('turns images into links, so nothing loads from another host', () => {
    const html = renderMarkdown('![pixel](https://example.com/p.png)');

    expect(html).not.toContain('<img');
    expect(html).toContain('<a href="https://example.com/p.png"');
    expect(html).toContain('>pixel</a>');
  });
});

describe('markdownToPlainText', () => {
  it('keeps the prose and drops the syntax and headings', () => {
    const text = markdownToPlainText(
      '## Game plan\n\nLead **Incineroar** + [Rillaboom](https://x.y).\n\n- Fake Out\n1. Tailwind',
    );

    expect(text).toBe('Lead Incineroar + Rillaboom. Fake Out Tailwind');
  });
});
