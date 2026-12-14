/**
 * Square hero illustrations, widened to 16:9 by continuing their dotted background.
 * The soft green circle that was cut off at the old square edge is drawn on out to
 * its full round shape, and the drawing is scaled up 15% (9% on Programmatic) so it
 * fills more of the frame. No text, numbers or artwork are cropped or changed.
 * Alt text stays on the page.
 */
const wideByAssetId: Record<string, string> = {
  '0eb23e5850c999d3d72131fd57cdd674e6346ab7': '/images/heroes/wide-v2/results.webp',
  bd998d29f3654e29ff89b6f2e2e2aaa7c2ed1729: '/images/heroes/wide-v2/ai-automation.webp',
  c436108ce14ea53f31cdd36ff8022d40b9ea71cd: '/images/heroes/wide-v2/paid-social.webp',
  '242b68d8e5f9d058e56a4e35f28c7aaabbadb070': '/images/heroes/wide-v2/call-tracking.webp',
  '8bbaba1fd9febd267092d94a548a914624b86611': '/images/heroes/wide-v2/ad-creative.webp',
  cca6b04507e169ce6261f9fa0faa4b4955cb44be: '/images/heroes/wide-v2/attribution.webp',
  '17c9ce38013d4a0a389fb426ccd3639612c99df5': '/images/heroes/wide-v2/healthcare-pharma.webp',
  '55d030fc8e02eff35b2ab52ddf55fa5ad355cf04': '/images/heroes/wide-v2/programmatic.webp',
  '8ad714e0db135afa7685352eb71ead6897695174': '/images/heroes/wide-v2/first-party-data.webp',
  '7a2af075629c8cbd855091dfbb99b4ae4f07d26c': '/images/heroes/wide-v2/privacy-governance.webp',
  '77eadce8dc7692eb7cd007c2bdcf2a4f6f2ae7d1': '/images/heroes/wide-v2/audience-modeling.webp',
  '2a24960bfe8170ec404eed72c5912e48b7c3c8a1': '/images/heroes/wide-v2/discovery-audit.webp',
  '3f8f78b62d9b0b90e7bef5317b80e9b65c5ce0f2': '/images/heroes/wide-v2/reporting.webp',
  '9cea2bf4e96fad3f923bf0c8251c2452537d5874': '/images/heroes/wide-v2/cro.webp',
  '5e8a91554a10f27f5d76bab7cdf8c76f1b83d8d4': '/images/heroes/wide-v2/landing-pages.webp',
};

export function wideHeroSrc(src: string): string {
  if (!src) return src;
  for (const [id, local] of Object.entries(wideByAssetId)) {
    if (src.includes(id)) return local;
  }
  return src;
}
