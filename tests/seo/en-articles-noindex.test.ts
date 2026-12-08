import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/articles/repository", () => ({
  getPublishedArticleBySlug: async () => null,
  listPublishedArticles: async () => [],
}));

import { metadata as enServicesMetadata } from "@/app/en/services/page";
import { generateMetadata as generateEnArticleMetadata } from "@/app/en/insights/[slug]/page";
import sitemap from "@/app/sitemap";
import { generateMetadata as generateZhArticleMetadata } from "@/app/insights/[slug]/page";
import { EN_ARTICLES_INDEXABLE, getPublishedEnglishArticles } from "@/lib/articles/english";
import { SITE_URL } from "@/lib/site";

describe("translated English article indexing", () => {
  it("keeps the approved English-article noindex switch disabled", () => {
    expect(EN_ARTICLES_INDEXABLE).toBe(false);
  });

  it("noindexes every published English article instead of a single slug", async () => {
    const articles = getPublishedEnglishArticles();
    expect(articles.length).toBeGreaterThan(1);

    for (const article of articles) {
      const metadata = await generateEnArticleMetadata({ params: Promise.resolve({ slug: article.slug }) });

      expect(metadata.robots).toEqual({ index: false, follow: true });
      expect(metadata.alternates).toEqual({ canonical: `${SITE_URL}/en/insights/${article.slug}` });
    }
  });

  it("keeps Chinese article metadata indexable without an English alternate", async () => {
    for (const article of getPublishedEnglishArticles()) {
      const metadata = await generateZhArticleMetadata({ params: Promise.resolve({ slug: article.slug }) });

      expect(metadata.robots).toBeUndefined();
      expect(metadata.alternates).toEqual({ canonical: `${SITE_URL}/insights/${article.slug}` });
    }
  });

  it("keeps English service metadata indexable with hreflang", () => {
    expect(enServicesMetadata.robots).toBeUndefined();
    expect(enServicesMetadata.alternates).toEqual({
      canonical: "/en/services",
      languages: {
        "zh-Hant": "/services",
        en: "/en/services",
        "x-default": "/services",
      },
    });
  });

  it("excludes every English article sitemap entry and its Chinese alternate", async () => {
    const entries = await sitemap();

    expect(entries).toEqual(expect.arrayContaining([
      expect.objectContaining({ url: `${SITE_URL}/en` }),
      expect.objectContaining({ url: `${SITE_URL}/en/insights` }),
      expect.objectContaining({ url: `${SITE_URL}/en/services` }),
    ]));

    for (const article of getPublishedEnglishArticles()) {
      const zhUrl = `${SITE_URL}/insights/${article.slug}`;
      expect(entries).not.toContainEqual(expect.objectContaining({ url: `${SITE_URL}/en/insights/${article.slug}` }));
      expect(entries.find((entry) => entry.url === zhUrl)?.alternates).toBeUndefined();
    }
  });
});
