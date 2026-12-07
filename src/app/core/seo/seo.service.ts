import { DOCUMENT, inject, Injectable } from '@angular/core';

import { Meta, Title } from '@angular/platform-browser';

import { DEFAULT_DESCRIPTION, pageDescription, pageTitle, SITE_ORIGIN } from './seo-text';

@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly meta = inject(Meta);
  private readonly title = inject(Title);
  private readonly document = inject(DOCUMENT);

  setPage(title: string | null, description: string = DEFAULT_DESCRIPTION): void {
    const fullTitle = pageTitle(title);
    const snippet = pageDescription(description);

    this.title.setTitle(fullTitle);
    this.meta.updateTag({ name: 'description', content: snippet });
    this.meta.updateTag({ property: 'og:title', content: fullTitle });
    this.meta.updateTag({ property: 'og:description', content: snippet });
    this.meta.updateTag({ name: 'twitter:title', content: fullTitle });
    this.meta.updateTag({ name: 'twitter:description', content: snippet });
  }

  setCanonical(path: string): void {
    const href = SITE_ORIGIN + path;
    let link = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');

    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.document.head.appendChild(link);
    }

    link.setAttribute('href', href);
    this.meta.updateTag({ property: 'og:url', content: href });
  }

  setNoindex(noindex: boolean): void {
    if (noindex) {
      this.meta.updateTag({ name: 'robots', content: 'noindex, follow' });
      return;
    }

    this.meta.removeTag('name="robots"');
  }
}
