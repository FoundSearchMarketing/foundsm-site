import { sanityClient, urlFor } from './sanity';
import { getStaleness } from './staleness';
import { normalizeLegacyAssetUrl } from './legacyAssets';
import { resolveCtaLabels } from './blogPostCtaLabels';
import { shouldCropToHeroFrame } from './sanityImageDimensions';

export interface BlogPostCategory {
  label: string;
  slug: string;
}

export interface RelatedBlogPost {
  slug: string;
  title: string;
  publishedAt: string;
  publishedLabel: string;
}

export interface BlogPost {
  id: number;
  slug: string;
  title: string;
  seoTitle: string;
  seoDescription: string;
  canonicalUrl: string;
  robots: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  twitterCard?: string;
  twitterTitle?: string;
  twitterDescription?: string;
  twitterImage?: string;
  schemaJson?: string;
  excerpt: string;
  /** Article-specific CTA button label shown on insights cards (without the arrow). */
  ctaLabel: string;
  publishedAt: string;
  modifiedAt?: string;
  lastReviewed?: string;
  evergreen: boolean;
  publishedLabel: string;
  authorName: string;
  authorTitle: string;
  authorUrl: string;
  heroImage: string;
  cardImage: string;
  featuredVideo: string;
  heroImageAlt: string;
  contentHtml: string;
  categories: BlogPostCategory[];
  relatedPosts: RelatedBlogPost[];
}

export interface BlogPostNavigation {
  previous?: BlogPost;
  next?: BlogPost;
}

type SanitySlug = { current?: string };
type SanityCategory = { title?: string; slug?: SanitySlug };
type SanityAuthor = {
  name?: string;
  title?: string;
  slug?: string;
  linkedin?: string;
  imageUrl?: string;
  profileImageAlt?: string;
};
type SanitySpan = {
  _key?: string;
  _type: 'span';
  text?: string;
  marks?: string[];
};
type SanityMarkDef = {
  _key: string;
  _type: string;
  href?: string;
};
type SanityBlock = {
  _key?: string;
  _type: string;
  style?: string;
  children?: SanitySpan[];
  markDefs?: SanityMarkDef[];
  listItem?: 'bullet' | 'number';
  level?: number;
  asset?: { _ref: string };
  url?: string;
  mimeType?: string;
  alt?: string;
  caption?: string;
  title?: string;
};
type SanityBlogPost = {
  _id: string;
  title?: string;
  slug?: SanitySlug;
  publishedAt?: string;
  lastReviewed?: string;
  evergreen?: boolean;
  excerpt?: string;
  ctaLabel?: string;
  body?: SanityBlock[];
  featuredImage?: SanityBlock;
  featuredVideo?: string;
  seoTitle?: string;
  seoDescription?: string;
  canonicalUrl?: string;
  robots?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: SanityBlock;
  twitterCard?: string;
  twitterTitle?: string;
  twitterDescription?: string;
  twitterImage?: SanityBlock;
  schemaJson?: string;
  category?: SanityCategory | null;
  categories?: SanityCategory[] | null;
  author?: SanityAuthor | null;
};
type RenderGroup =
  | { type: 'list'; listType: 'bullet' | 'number'; items: SanityBlock[] }
  | { type: 'block'; block: SanityBlock };
type RenderState = { sectionCount: number };
type RenderOptions = { linkClass?: string };
type QuoteAuthor = {
  name?: string;
  title?: string;
  imageUrl?: string;
  profileImageAlt?: string;
};

const sanityBlogPostsQuery = `*[_type == "blogPost"] | order(publishedAt desc) {
  _id,
  title,
  slug,
  publishedAt,
  lastReviewed,
  evergreen,
  excerpt,
  ctaLabel,
  body[]{
    ...,
    _type == "file" => {
      ...,
      "url": asset->url,
      "mimeType": asset->mimeType
    }
  },
  featuredImage,
  "featuredVideo": featuredVideo.asset->url,
  seoTitle,
  seoDescription,
  canonicalUrl,
  robots,
  ogTitle,
  ogDescription,
  ogImage,
  twitterCard,
  twitterTitle,
  twitterDescription,
  twitterImage,
  schemaJson,
  "categories": categories[]->{ title, slug },
  "category": category->{ title, slug },
  "author": author->{ name, title, "slug": slug.current, linkedin, "imageUrl": coalesce(profileImage, image.asset->url), profileImageAlt }
}`;

const sanityQuoteAuthorsQuery = `*[_type == "author"] {
  name,
  title,
  "imageUrl": coalesce(profileImage, image.asset->url),
  profileImageAlt
}`;

let blogPostsPromise: Promise<BlogPost[]> | undefined;

export async function getAllBlogPosts(): Promise<BlogPost[]> {
  blogPostsPromise ??= loadSanityBlogPosts();
  return blogPostsPromise;
}

export async function getBlogPostBySlug(slug: string | undefined): Promise<BlogPost | undefined> {
  if (!slug) return undefined;
  const posts = await getAllBlogPosts();
  return posts.find((post) => post.slug === slug);
}

export async function getBlogPostNavigation(slug: string): Promise<BlogPostNavigation> {
  const posts = await getAllBlogPosts();
  const index = posts.findIndex((post) => post.slug === slug);
  if (index === -1) return {};

  return {
    previous: posts[index + 1],
    next: posts[index - 1],
  };
}

export async function getAllBlogCategories(): Promise<BlogPostCategory[]> {
  const categories = new Map<string, BlogPostCategory>();
  const posts = await getAllBlogPosts();
  posts.forEach((post) => {
    post.categories.forEach((category) => categories.set(category.slug, category));
  });
  return [...categories.values()].sort((a, b) => a.label.localeCompare(b.label));
}

export async function getLatestBlogPosts(limit = 2): Promise<BlogPost[]> {
  const posts = await getAllBlogPosts();
  return posts.slice(0, limit);
}

export function toLatestPostCards(posts: BlogPost[], limit = 2) {
  return posts.slice(0, limit).map((post) => ({
    type: 'Blog',
    categories: post.categories.map((category) => category.label).join(', '),
    title: post.title,
    href: `/insights/${post.slug}/`,
    imageSrc: normalizeLegacyAssetUrl(post.cardImage || post.heroImage),
    imageAlt: post.heroImageAlt,
    videoSrc: normalizeLegacyAssetUrl(post.featuredVideo),
    date: post.publishedLabel,
    excerpt: post.excerpt,
    ctaLabel: post.ctaLabel,
  }));
}

export function toInsightsArticleCards(posts: BlogPost[]) {
  return posts.map((post) => ({
    id: post.id,
    title: post.title,
    url: `/insights/${post.slug}/`,
    categories: post.categories,
    dateLabel: post.publishedLabel,
    datetime: post.publishedAt,
    excerpt: post.excerpt,
    ctaLabel: post.ctaLabel,
    image: {
      src: normalizeLegacyAssetUrl(post.cardImage || post.heroImage),
      width: 1200,
      height: 706,
      alt: post.heroImageAlt,
      wpImageId: post.id,
    },
    videoSrc: normalizeLegacyAssetUrl(post.featuredVideo),
  }));
}

async function loadSanityBlogPosts(): Promise<BlogPost[]> {
  let sanityPosts: SanityBlogPost[];
  let quoteAuthors: QuoteAuthor[];

  try {
    [sanityPosts, quoteAuthors] = await Promise.all([
      sanityClient.fetch<SanityBlogPost[]>(sanityBlogPostsQuery),
      sanityClient.fetch<QuoteAuthor[]>(sanityQuoteAuthorsQuery),
    ]);
  } catch (error) {
    throw new Error(`Unable to load Sanity blog posts: ${formatUnknownError(error)}`);
  }

  if (!Array.isArray(sanityPosts)) {
    throw new Error('Unable to load Sanity blog posts: Sanity returned an unexpected response.');
  }
  if (!Array.isArray(quoteAuthors)) quoteAuthors = [];

  const slugs = new Set(sanityPosts.map((post) => post.slug?.current).filter(Boolean) as string[]);
  const posts = sanityPosts.map((post) => mapSanityPost(post, slugs, quoteAuthors)).filter(Boolean) as BlogPost[];

  if (posts.length === 0) {
    throw new Error(`Unable to load Sanity blog posts: Sanity returned ${sanityPosts.length} records, but none had a usable slug and title.`);
  }

  return attachRelatedPosts(attachCtaLabels(posts.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))));
}

function attachCtaLabels(posts: BlogPost[]): BlogPost[] {
  const labels = resolveCtaLabels(posts);
  return posts.map((post) => ({ ...post, ctaLabel: labels.get(post.slug) ?? post.ctaLabel }));
}

// Bylines for these authors render as plain text instead of linking to an author page.
const UNLINKED_AUTHOR_SLUGS = new Set([
  'found-search-marketing',
  'andrew-thomas',
  'becca-reagle',
  'guest',
  'joe-shearer',
  'logan-hartman',
  'megan-hackman',
  'qing-zhao',
  'rachel-keen',
  'thomas-brodbeck',
]);

function mapSanityPost(post: SanityBlogPost, slugs: Set<string>, quoteAuthors: QuoteAuthor[]): BlogPost | undefined {
  const slug = post.slug?.current;
  if (!slug || !post.title) return undefined;

  const publishedAt = normalizeDate(post.publishedAt);
  const categories = normalizeCategories(post.categories, post.category);

  // Standard images are cropped to the 3:2 hero frame; panoramic banners are served whole.
  const heroImage = imageUrl(post.featuredImage, 1200, shouldCropToHeroFrame(post.featuredImage?.asset?._ref) ? 801 : undefined);
  const cardImage = imageUrl(post.featuredImage, 1200, undefined, { ignoreImageParams: true });
  const featuredVideo = normalizeLegacyAssetUrl(post.featuredVideo);
  const canonicalUrl = post.canonicalUrl || `https://foundsm.com/insights/${slug}/`;
  const lastReviewed = normalizeOptionalDate(post.lastReviewed);

  return {
    id: stableId(post._id || slug),
    slug,
    title: post.title,
    seoTitle: post.seoTitle || `${post.title} | Found Search Marketing`,
    seoDescription: post.seoDescription || post.excerpt || '',
    canonicalUrl,
    robots: post.robots || 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    ogTitle: post.ogTitle,
    ogDescription: post.ogDescription,
    ogImage: imageUrl(post.ogImage, 1200, 630),
    twitterCard: post.twitterCard,
    twitterTitle: post.twitterTitle,
    twitterDescription: post.twitterDescription,
    twitterImage: imageUrl(post.twitterImage, 1200, 630),
    schemaJson: post.schemaJson,
    excerpt: post.excerpt || post.seoDescription || '',
    // Raw editorial value; the final per-article label is resolved in attachCtaLabels.
    ctaLabel: post.ctaLabel || '',
    publishedAt,
    modifiedAt: lastReviewed || publishedAt,
    lastReviewed,
    evergreen: Boolean(post.evergreen),
    publishedLabel: formatDateLabel(post.publishedAt || publishedAt),
    authorName: post.author?.name || '',
    authorTitle: post.author?.title || '',
    authorUrl:
      post.author?.slug && !UNLINKED_AUTHOR_SLUGS.has(post.author.slug)
        ? `/insights/authors/${post.author.slug}/`
        : '',
    heroImage,
    cardImage,
    featuredVideo,
    heroImageAlt: post.featuredImage?.alt || post.title,
    contentHtml: renderContentHtml(post.body || [], slugs, quoteAuthors, post.title),
    categories,
    relatedPosts: [],
  };
}

function attachRelatedPosts(posts: BlogPost[]): BlogPost[] {
  return posts.map((post) => ({
    ...post,
    relatedPosts: selectRelatedPosts(post, posts),
  }));
}

function selectRelatedPosts(post: BlogPost, posts: BlogPost[], limit = 2): RelatedBlogPost[] {
  const categorySlugs = new Set(post.categories.map((category) => category.slug));
  const candidates = posts.filter((candidate) => candidate.slug !== post.slug);
  const freshCandidates = candidates.filter((candidate) => !getStaleness(candidate).showNotice);
  const selected = [
    ...rankRelatedPosts(post, freshCandidates, categorySlugs),
    ...rankRelatedPosts(post, candidates, categorySlugs),
  ];
  const deduped = new Map<string, BlogPost>();

  for (const candidate of selected) {
    if (!deduped.has(candidate.slug)) deduped.set(candidate.slug, candidate);
    if (deduped.size >= limit) break;
  }

  return [...deduped.values()].map(toRelatedPost);
}

function rankRelatedPosts(post: BlogPost, candidates: BlogPost[], categorySlugs: Set<string>): BlogPost[] {
  const sameCategory = candidates.filter((candidate) => candidate.categories.some((category) => categorySlugs.has(category.slug)));
  const sameCategorySlugs = new Set(sameCategory.map((candidate) => candidate.slug));
  const fallback = candidates.filter((candidate) => !sameCategorySlugs.has(candidate.slug));

  return [...sameCategory, ...fallback].filter((candidate) => candidate.slug !== post.slug);
}

function toRelatedPost(post: BlogPost): RelatedBlogPost {
  return {
    slug: post.slug,
    title: post.title,
    publishedAt: post.publishedAt,
    publishedLabel: post.publishedLabel,
  };
}

function normalizeCategories(categories: SanityCategory[] | null | undefined, legacyCategory: SanityCategory | null | undefined): BlogPostCategory[] {
  const normalized = new Map<string, BlogPostCategory>();

  for (const category of categories?.length ? categories : legacyCategory ? [legacyCategory] : []) {
    if (!category?.title) continue;

    const normalizedCategory = {
      label: category.title,
      slug: category.slug?.current || slugify(category.title),
    };
    normalized.set(normalizedCategory.slug, normalizedCategory);
  }

  return [...normalized.values()];
}

function renderContentHtml(blocks: SanityBlock[], slugs: Set<string>, quoteAuthors: QuoteAuthor[], postTitle: string): string {
  const state = { sectionCount: 0 };
  const groups = groupBlocks(blocks);
  const htmlParts: string[] = [];

  for (let index = 0; index < groups.length; index++) {
    const group = groups[index];
    const nextGroup = groups[index + 1];

    if (group.type === 'block' && isPullQuoteBlock(group.block)) {
      const attributionBlock = nextGroup?.type === 'block' && isAttributionBlock(nextGroup.block) ? nextGroup.block : undefined;
      htmlParts.push(renderPullQuote(group.block, attributionBlock, slugs, quoteAuthors));
      if (attributionBlock) index++;
      continue;
    }

    const html = renderGroup(group, slugs, state, postTitle);
    if (html) htmlParts.push(html);
  }

  const bodyHtml = htmlParts.join('');

  return `<section class="blog-post__content-section article-content">${bodyHtml}</section>`;
}

function groupBlocks(blocks: SanityBlock[]): RenderGroup[] {
  const groups: RenderGroup[] = [];

  for (const block of blocks) {
    if (block._type === 'block' && block.listItem) {
      const last = groups[groups.length - 1];
      if (last?.type === 'list' && last.listType === block.listItem) {
        last.items.push(block);
      } else {
        groups.push({ type: 'list', listType: block.listItem, items: [block] });
      }
      continue;
    }

    groups.push({ type: 'block', block });
  }

  return groups;
}

function renderGroup(group: RenderGroup, slugs: Set<string>, state: RenderState, postTitle: string): string {
  if (group.type === 'list') {
    if (isTableOfContentsList(group)) {
      const items = group.items
        .map((block) => `<li class="blog-post__toc-item">${renderChildren(block, slugs, { linkClass: 'blog-post__toc-link' })}</li>`)
        .join('');
      return `<nav class="blog-post__toc" aria-label="Table of contents"><h2 class="blog-post__toc-title">Table of Contents</h2><ul class="blog-post__toc-list">${items}</ul></nav>`;
    }

    const tag = group.listType === 'bullet' ? 'ul' : 'ol';
    const items = group.items.map((block) => `<li>${renderChildren(block, slugs)}</li>`).join('');
    return `<${tag}>${items}</${tag}>`;
  }

  return renderBlock(group.block, slugs, state, postTitle);
}

function renderBlock(block: SanityBlock, slugs: Set<string>, state: RenderState, postTitle: string): string {
  if (block._type === 'image' && block.asset) {
    const src = imageUrl(block, 1200);
    if (!src) return '';
    const alt = block.alt || block.caption || postTitle;

    return [
      '<figure class="blog-post__figure">',
      `<img src="${escapeAttribute(src)}" alt="${escapeAttribute(alt)}" loading="lazy">`,
      block.caption ? `<figcaption>${escapeHtml(block.caption)}</figcaption>` : '',
      '</figure>',
    ].join('');
  }

  if (block._type === 'file') {
    const src = normalizeLegacyAssetUrl(block.url);
    if (!src || !isVideoUrl(src, block.mimeType)) return '';

    const type = block.mimeType || videoMimeType(src);

    return [
      '<figure class="blog-post__figure blog-post__figure--video">',
      '<video class="blog-post__content-video" controls playsinline preload="metadata">',
      `<source src="${escapeAttribute(src)}" type="${escapeAttribute(type)}">`,
      '</video>',
      block.caption ? `<figcaption>${escapeHtml(block.caption)}</figcaption>` : '',
      '</figure>',
    ].join('');
  }

  if (block._type === 'videoEmbed') {
    return renderVideoEmbed(block);
  }

  if (block._type !== 'block') return '';

  const inner = renderChildren(block, slugs);
  if (!inner.trim()) return '';

  const style = block.style || 'normal';
  if (style === 'blockquote') return `<blockquote><p>${inner}</p></blockquote>`;
  if (/^h[1-6]$/.test(style)) {
    const id = style === 'h2' ? ` id="section${++state.sectionCount}"` : '';
    // The post title is the only H1 on the page, so a body h1 block renders
    // as an h2 with the standard body H2 styling. It takes no section id, so
    // the existing section anchors keep their numbers.
    const tag = style === 'h1' ? 'h2' : style;
    return `<${tag}${id}>${inner}</${tag}>`;
  }

  return `<p>${inner}</p>`;
}

function renderPullQuote(block: SanityBlock, attributionBlock: SanityBlock | undefined, slugs: Set<string>, quoteAuthors: QuoteAuthor[]): string {
  const quoteHtml = renderChildren(block, slugs);
  const attributionText = attributionBlock ? blockText(attributionBlock) : '';
  const matchedAuthor = findQuoteAuthor(attributionText, quoteAuthors);
  const imageUrl = matchedAuthor?.imageUrl ? normalizeLegacyAssetUrl(matchedAuthor.imageUrl) : '';
  const imageAlt = matchedAuthor?.profileImageAlt || matchedAuthor?.name || '';

  return [
    '<figure class="blog-post__quote">',
    '<div class="blog-post__quote-content">',
    '<div class="blog-post__quote-mark" aria-hidden="true">&ldquo;</div>',
    `<blockquote class="blog-post__quote-copy"><p>${quoteHtml}</p></blockquote>`,
    attributionText ? `<figcaption class="blog-post__quote-author">${escapeHtml(attributionText)}</figcaption>` : '',
    '</div>',
    imageUrl
      ? `<div class="blog-post__quote-media"><img src="${escapeAttribute(imageUrl)}" alt="${escapeAttribute(imageAlt)}" loading="lazy"></div>`
      : '',
    '</figure>',
  ].join('');
}

function isPullQuoteBlock(block: SanityBlock): boolean {
  if (block._type !== 'block') return false;
  if (block.style === 'blockquote') return true;
  if ((block.style || 'normal') !== 'normal') return false;

  const text = blockText(block).trim();
  if (!/^["'“‘]/.test(text) || !/["'”’]$/.test(text)) return false;

  const spans = block.children || [];
  const textSpans = spans.filter((span) => (span.text || '').trim());
  return textSpans.length > 0 && textSpans.every((span) => span.marks?.includes('strong'));
}

function isAttributionBlock(block: SanityBlock): boolean {
  if (block._type !== 'block' || (block.style || 'normal') !== 'normal') return false;

  const text = blockText(block).trim();
  if (!/^[-–—]\s*\S+/.test(text)) return false;

  const spans = block.children || [];
  return spans.some((span) => span.marks?.includes('em'));
}

function findQuoteAuthor(attributionText: string, quoteAuthors: QuoteAuthor[]): QuoteAuthor | undefined {
  const speakerName = attributionText
    .replace(/^[-–—]\s*/, '')
    .split(/[|,]/)[0]
    .trim();
  if (!speakerName) return undefined;

  const normalizedSpeaker = normalizePersonName(speakerName);
  return quoteAuthors.find((author) => normalizePersonName(author.name || '') === normalizedSpeaker);
}

function normalizePersonName(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function blockText(block: SanityBlock): string {
  return (block.children || []).map((span) => span.text || '').join('');
}

function renderChildren(block: SanityBlock, slugs: Set<string>, options: RenderOptions = {}): string {
  const markDefs = block.markDefs || [];
  return (block.children || []).map((span) => renderSpan(span, markDefs, slugs, options)).join('');
}

function renderSpan(span: SanitySpan, markDefs: SanityMarkDef[], slugs: Set<string>, options: RenderOptions): string {
  let text = escapeHtml(span.text || '').replace(/\n/g, '<br>');

  for (const mark of span.marks || []) {
    if (mark === 'strong') text = `<strong>${text}</strong>`;
    else if (mark === 'em') text = `<em>${text}</em>`;
    else if (mark === 'underline') text = `<u>${text}</u>`;
    else if (mark === 'code') text = `<code>${text}</code>`;
    else {
      const def = markDefs.find((markDef) => markDef._key === mark);
      if (def?._type === 'link' && def.href) {
        const href = rewriteHref(def.href, slugs);
        const external = /^https?:\/\//i.test(href);
        const rel = external ? ' rel="noopener noreferrer" target="_blank"' : '';
        const className = options.linkClass ? ` class="${escapeAttribute(options.linkClass)}"` : '';
        text = `<a${className} href="${escapeAttribute(href)}"${rel}>${text}</a>`;
      }
    }
  }

  return text;
}

function isTableOfContentsList(group: Extract<RenderGroup, { type: 'list' }>): boolean {
  if (group.listType !== 'bullet' || group.items.length < 3) return false;

  return group.items.every((block) => {
    const linkedMarks = new Set((block.children || []).flatMap((span) => span.marks || []));
    return (block.markDefs || []).some((markDef) => linkedMarks.has(markDef._key) && /^#section\d+$/i.test(markDef.href || ''));
  });
}

function rewriteHref(href: string, slugs: Set<string>): string {
  const normalizedKnownHref = normalizeKnownFoundHref(href);
  if (normalizedKnownHref) return normalizedKnownHref;

  try {
    const url = new URL(href, 'https://foundsm.com');
    const isFoundDomain = url.hostname === 'foundsm.com' || url.hostname === 'www.foundsm.com';
    const match = url.pathname.match(/^\/insights\/([^/]+)\/?$/);

    if (isFoundDomain && match && slugs.has(match[1])) {
      return `/insights/${match[1]}/${url.search}${url.hash}`;
    }
  } catch {
    return href;
  }

  return href;
}

function normalizeKnownFoundHref(href: string): string | undefined {
  try {
    const url = new URL(href, 'https://foundsm.com');
    const isFoundDomain = url.hostname === 'foundsm.com' || url.hostname === 'www.foundsm.com';
    if (!isFoundDomain) return undefined;

    if (url.pathname.toLowerCase() === '/dataconnect/' || url.pathname.toLowerCase() === '/dataconnect') {
      return `/dataconnect/${url.search}${url.hash}`;
    }
  } catch {
    return undefined;
  }

  return undefined;
}

function imageUrl(
  source: SanityBlock | string | undefined,
  width: number,
  height?: number,
  options: { ignoreImageParams?: boolean } = {},
): string {
  if (typeof source === 'string') return normalizeLegacyAssetUrl(source);
  if (!source?.asset) return '';

  try {
    const builder = (options.ignoreImageParams ? urlFor(source as any).ignoreImageParams() : urlFor(source as any))
      .width(width)
      .auto('format');
    return normalizeLegacyAssetUrl(height ? builder.height(height).fit('crop').url() : builder.url());
  } catch {
    return '';
  }
}

function renderVideoEmbed(block: SanityBlock): string {
  const url = normalizeLegacyAssetUrl(block.url);
  if (!url) return '';

  const embed = videoEmbedUrl(url);
  const title = block.title || block.caption || 'Embedded video';

  if (!embed) {
    return [
      '<figure class="blog-post__figure blog-post__figure--video">',
      `<a class="blog-post__video-fallback" href="${escapeAttribute(url)}" rel="noopener noreferrer" target="_blank">${escapeHtml(title)}</a>`,
      block.caption ? `<figcaption>${escapeHtml(block.caption)}</figcaption>` : '',
      '</figure>',
    ].join('');
  }

  return [
    '<figure class="blog-post__figure blog-post__figure--video">',
    '<div class="blog-post__video-embed">',
    `<iframe src="${escapeAttribute(embed)}" title="${escapeAttribute(title)}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>`,
    '</div>',
    block.caption ? `<figcaption>${escapeHtml(block.caption)}</figcaption>` : '',
    '</figure>',
  ].join('');
}

function videoEmbedUrl(value: string): string {
  try {
    const url = new URL(value);
    const hostname = url.hostname.replace(/^www\./, '').toLowerCase();

    if (hostname === 'youtu.be') {
      const id = url.pathname.split('/').filter(Boolean)[0];
      return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}` : '';
    }

    if (hostname === 'youtube.com' || hostname === 'm.youtube.com' || hostname === 'youtube-nocookie.com') {
      const id = url.searchParams.get('v') || url.pathname.match(/^\/(?:embed|shorts|live)\/([^/?#]+)/)?.[1];
      return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}` : '';
    }

    if (hostname === 'vimeo.com' || hostname === 'player.vimeo.com') {
      const id = url.pathname.match(/\/(?:video\/)?(\d+)/)?.[1];
      return id ? `https://player.vimeo.com/video/${encodeURIComponent(id)}` : '';
    }
  } catch {
    return '';
  }

  return '';
}

function normalizeDate(value: string | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toISOString().slice(0, 10);
}

function normalizeOptionalDate(value: string | undefined): string | undefined {
  const normalized = normalizeDate(value);
  return normalized || undefined;
}

function formatDateLabel(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
    year: 'numeric',
  }).format(date);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeAttribute(value: string): string {
  return escapeHtml(value).replace(/'/g, '&#39;');
}

function stableId(value: string): number {
  let hash = 0;
  for (const char of value) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  return hash;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function isVideoUrl(value: string, mimeType = ''): boolean {
  return /^video\//i.test(mimeType) || /\.(mp4|webm|mov|m4v)(?:[?#].*)?$/i.test(value);
}

function videoMimeType(value: string): string {
  const pathname = value.split(/[?#]/)[0].toLowerCase();
  if (pathname.endsWith('.webm')) return 'video/webm';
  return 'video/mp4';
}

function formatUnknownError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
