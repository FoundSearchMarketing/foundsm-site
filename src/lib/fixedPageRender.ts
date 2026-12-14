import type { CapabilityDetailPageData } from './fixedPageData';
import { imageUrl, portableTextToPlainText, renderSimplePortableText } from './simplePortableText';
import { wideHeroSrc } from './wideHeroArt';

type CardList = NonNullable<CapabilityDetailPageData['primaryCards']>['cards'];
type LogoList = NonNullable<CapabilityDetailPageData['logoMarquee']>['logos'];
type TabList = NonNullable<CapabilityDetailPageData['featureTabs']>['tabs'];

export const richHtml = renderSimplePortableText;
export const richText = portableTextToPlainText;

/** Hosts stored without a scheme (foundsm.com/contact-us) must not resolve relative to the page. */
export function absoluteHref(href?: string) {
  if (!href) return href;
  const value = href.trim();
  if (!value) return value;
  if (/^[a-z][a-z0-9+.-]*:/i.test(value) || value.startsWith('/') || value.startsWith('#') || value.startsWith('?')) {
    return value;
  }
  return `https://${value.replace(/^\/+/, '')}`;
}
const toImageUrl = (source: unknown) => imageUrl(source as Parameters<typeof imageUrl>[0]);
const toVideoUrl = (item?: { videoUrl?: string; videoFile?: any }) => {
  const directUrl = typeof item?.videoUrl === 'string' ? item.videoUrl.trim() : '';
  const fileUrl = typeof item?.videoFile?.asset?.url === 'string' ? item.videoFile.asset.url.trim() : '';
  return fileUrl || directUrl;
};
export const srcFor = toImageUrl;

export function imageProps(
  item?: { image?: any; imageAlt?: string; videoFile?: any; videoUrl?: string },
  loading: 'eager' | 'lazy' = 'lazy',
) {
  const imageSrc = wideHeroSrc(toImageUrl(item?.image) || '');
  const videoSrc = toVideoUrl(item);
  const src = videoSrc || imageSrc;
  return src ? { src, alt: item?.imageAlt || '', loading } : undefined;
}

export function cardsFor(cards: CardList = []) {
  return cards.map((card) => {
    const videoSrc = toVideoUrl(card as any);
    const imageSrc = toImageUrl(card.image);
    return {
      title: card.title || '',
      number: (card as any).number,
      lead: card.lead,
      meta: (card as any).meta,
      body: portableTextToPlainText(card.body),
      bodyHtml: renderSimplePortableText(card.body),
      ctaLabel: (card as any).cta?.label,
      ctaHref: absoluteHref((card as any).cta?.href),
      ctaNewTab: (card as any).cta?.newTab === true,
      icon: toImageUrl(card.icon),
      image: videoSrc || imageSrc,
      imageAlt: card.imageAlt,
    };
  });
}

export function tabsFor(tabs: TabList = []) {
  return tabs.map((tab) => {
    const videoSrc = toVideoUrl(tab as any);
    const imageSrc = toImageUrl(tab.image);
    return {
      title: tab.title || '',
      body: portableTextToPlainText(tab.body),
      bodyHtml: renderSimplePortableText(tab.body),
      ctaLabel: (tab as any).cta?.label,
      ctaHref: (tab as any).cta?.href,
      icon: toImageUrl(tab.icon),
      image: videoSrc || imageSrc,
      imageAlt: tab.imageAlt,
    };
  });
}

export function logosFor(logos: LogoList = []) {
  return logos
    .map((logo) => ({
      src: toImageUrl(logo.image),
      alt: logo.alt || '',
    }))
    .filter((logo): logo is { src: string; alt: string } => Boolean(logo.src));
}
