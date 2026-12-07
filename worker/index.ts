import { loadCatalog, loadMove, loadPokemon } from './catalog';
import { moveMeta, PageMeta, pokemonMeta } from './page-meta';
import { classify, Route } from './routing';
import { SECURITY_HEADERS } from './security-headers';
import { buildSitemap } from './sitemap';

import { isLegacyId } from '../src/app/shared/utils/legacy-id.util';
import { MOVE_PAGE_PATH, POKEMON_PAGE_PATH } from '../src/app/core/seo/seo-text';

/*
 * Edge worker in front of the Angular app. Cloudflare serves existing files (scripts, styles,
 * images, `/` itself) straight from the assets; every other path reaches this worker, which:
 *  - answers 404 for pages that don't exist, instead of the app shell with 200;
 *  - redirects old numeric Pokédex URLs, trailing slashes and capitals to the canonical URL;
 *  - writes each Pokédex page's title, description and canonical link into the HTML, so search
 *    engines and link previews that don't run JavaScript see them;
 *  - builds the sitemap from the catalog.
 * If the API can't be reached it serves the plain app shell rather than failing the page.
 */

const HTML_CACHE_CONTROL = 'no-cache';
const SITEMAP_CACHE_CONTROL = 'public, max-age=3600';

export default {
  async fetch(request, env): Promise<Response> {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
    }

    const url = new URL(request.url);
    const route = classify(url.pathname);

    switch (route.kind) {
      case 'redirect':
        return redirect(url, route.path);
      case 'sitemap':
        return sitemap(env);
      case 'pokemon':
      case 'move':
        return detailPage(request, env, url, route);
      case 'app':
        return shell(request, env, 200);
      case 'missing-file':
        return new Response('Not Found', { status: 404 });
      case 'not-found':
        return shell(request, env, 404);
    }
  },
} satisfies ExportedHandler<Env>;

async function detailPage(
  request: Request,
  env: Env,
  url: URL,
  route: Extract<Route, { kind: 'pokemon' | 'move' }>,
): Promise<Response> {
  const catalog = await loadCatalog(env.API_ORIGIN);
  if (!catalog) {
    return shell(request, env, 200);
  }

  const pages = route.kind === 'pokemon' ? catalog.pokemon : catalog.moves;
  const prefix = route.kind === 'pokemon' ? POKEMON_PAGE_PATH : MOVE_PAGE_PATH;

  if (isLegacyId(route.slug)) {
    const slug = pages.slugForId(Number(route.slug));
    return slug ? redirect(url, `${prefix}${slug}`) : shell(request, env, 404);
  }
  if (!pages.has(route.slug)) {
    return shell(request, env, 404);
  }

  const meta = await detailMeta(env, route.kind, route.slug);
  return shell(request, env, 200, meta);
}

async function detailMeta(
  env: Env,
  kind: 'pokemon' | 'move',
  slug: string,
): Promise<PageMeta | null> {
  if (kind === 'pokemon') {
    const pokemon = await loadPokemon(env.API_ORIGIN, slug);
    return pokemon ? pokemonMeta(slug, pokemon) : null;
  }
  const move = await loadMove(env.API_ORIGIN, slug);
  return move ? moveMeta(slug, move) : null;
}

async function sitemap(env: Env): Promise<Response> {
  const catalog = await loadCatalog(env.API_ORIGIN);
  if (!catalog) {
    return new Response('Sitemap temporarily unavailable', {
      status: 503,
      headers: { 'Retry-After': '3600' },
    });
  }
  return new Response(buildSitemap(catalog.index), {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': SITEMAP_CACHE_CONTROL,
    },
  });
}

/**
 * The app's `index.html` with the given status. With `meta`, the page's own title, description and
 * canonical link replace the site defaults. A 404 also gets `noindex`. Otherwise the HTML passes
 * through untouched, without running the rewriter.
 */
async function shell(
  request: Request,
  env: Env,
  status: number,
  meta: PageMeta | null = null,
): Promise<Response> {
  const asset = await env.ASSETS.fetch(new URL('/', request.url));
  const headers = new Headers(asset.headers);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    headers.set(name, value);
  }
  headers.set('Cache-Control', HTML_CACHE_CONTROL);

  const page = new Response(asset.body, { status, headers });
  const noindex = status === 404;
  return meta || noindex ? withHeadTags(page, noindex, meta) : page;
}

function withHeadTags(page: Response, noindex: boolean, meta: PageMeta | null): Response {
  const rewriter = new HTMLRewriter();

  if (meta) {
    rewriter
      .on('title', { element: (title) => void title.setInnerContent(meta.title) })
      .on(
        'meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]',
        {
          element: (tag) => void tag.setAttribute('content', meta.description),
        },
      )
      .on('meta[property="og:title"], meta[name="twitter:title"]', {
        element: (tag) => void tag.setAttribute('content', meta.title),
      })
      .on('meta[property="og:url"]', {
        element: (tag) => void tag.setAttribute('content', meta.canonical),
      })
      .on('head', {
        element: (head) =>
          void head.append(`<link rel="canonical" href="${escapeAttribute(meta.canonical)}" />`, {
            html: true,
          }),
      });
  }
  if (noindex) {
    rewriter.on('head', {
      element: (head) =>
        void head.append('<meta name="robots" content="noindex" />', { html: true }),
    });
  }

  return rewriter.transform(page);
}

function redirect(url: URL, path: string): Response {
  return Response.redirect(`${url.origin}${path}${url.search}`, 301);
}

function escapeAttribute(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}
