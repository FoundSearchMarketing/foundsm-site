import { block, type EditableImage, type SimplePortableTextBlock } from './simplePortableTextCore';

type Cta = { label?: string; href?: string };
type VideoFile = unknown;
type ImageField = { image?: EditableImage; imageAlt?: string; videoFile?: VideoFile; videoUrl?: string };
type RichSection = { heading?: string; body?: SimplePortableTextBlock[] };
type Card = { title?: string; lead?: string; body?: SimplePortableTextBlock[]; icon?: EditableImage; image?: EditableImage; imageAlt?: string; videoFile?: VideoFile; videoUrl?: string };
type Logo = { image?: EditableImage; alt?: string };
type FeatureTab = Card & { id?: string };

export type SeoFields = {
  seoTitle?: string;
  seoDescription?: string;
  canonicalUrl?: string;
  robots?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: EditableImage;
  twitterCard?: string;
  twitterTitle?: string;
  twitterDescription?: string;
  twitterImage?: EditableImage;
  schemaJson?: string;
};

export type AboutPageData = SeoFields & {
  hero: RichSection & ImageField;
  who: RichSection & ImageField & {
    eyebrow?: string;
    subheading?: string;
    credentials: Array<{ image?: EditableImage; alt?: string; text?: string }>;
  };
  mission: {
    eyebrow?: string;
    headingLines: string[];
    cards: Card[];
  };
  values: {
    eyebrow?: string;
    heading?: string;
    tabs: FeatureTab[];
  };
  approach: RichSection & ImageField & { eyebrow?: string; cta?: Cta };
  team: ImageField & { eyebrow?: string; heading?: string };
  teamCta: { body?: SimplePortableTextBlock[]; cta?: Cta };
};

export type CapabilitiesPageData = SeoFields & {
  hero: RichSection & ImageField;
  outcomes: RichSection & ImageField & { eyebrow?: string };
  /** The callout band under the hero: `heading` is the statement, `body` the supporting text, `cta` the link. Image and `prompt` belong to earlier layouts. */
  workflow: RichSection & ImageField & { prompt?: string; cta?: Cta };
  /**
   * Hub practices plus the AI section. `lead` is the one line on a hub card.
   * `body` stays in the data for editors and child-page reference; the hub does not render it.
   */
  details: Array<RichSection & ImageField & { id?: string; lead?: string; cta?: Cta }>;
};

export type CapabilityDetailPageData = SeoFields & {
  hero: RichSection & ImageField;
  split?: RichSection & ImageField & { eyebrow?: string };
  statement?: { lead?: string; body?: SimplePortableTextBlock[] };
  featureTabs?: { idPrefix?: string; tabs: FeatureTab[] };
  primaryCards?: { eyebrow?: string; title?: string; subtitle?: string; cards: Card[] };
  secondarySplit?: RichSection & ImageField & { eyebrow?: string };
  secondaryCards?: { eyebrow?: string; title?: string; subtitle?: string; cards: Card[] };
  logoMarquee?: { title?: string; logos: Logo[] };
  cta?: { title?: string; body?: SimplePortableTextBlock[]; cta?: Cta };
};

const mergeObject = <T extends Record<string, any>>(fallback: T, value?: Partial<T> | null): T => {
  const definedEntries = Object.entries(value || {}).filter(([, item]) => item !== null && item !== undefined);
  return {
    ...fallback,
    ...Object.fromEntries(definedEntries),
  };
};

const mergeList = <T extends Record<string, any>>(fallback: T[], value?: Partial<T>[] | null): T[] => {
  if (!Array.isArray(value)) return fallback;
  return value.map((item, index) => mergeObject(fallback[index] || ({} as T), item));
};

const keepBlocks = (value: SimplePortableTextBlock[] | undefined | null, fallback: SimplePortableTextBlock[] | undefined) => value ?? fallback;
const keepImageField = <T extends ImageField>(fallback: T, value?: Partial<T> | null): T => ({
  ...fallback,
  ...(value || {}),
  image: value?.image ?? fallback.image,
  imageAlt: value?.imageAlt ?? fallback.imageAlt,
});

export function mergeAboutPageData(value?: Partial<AboutPageData> | null): AboutPageData {
  const page = value || {};
  const defaults = defaultAboutPageData;
  return {
    ...defaults,
    ...page,
    hero: { ...keepImageField(defaults.hero, page.hero), body: keepBlocks(page.hero?.body, defaults.hero.body) },
    who: {
      ...keepImageField(defaults.who, page.who),
      body: keepBlocks(page.who?.body, defaults.who.body),
      credentials: mergeList(defaults.who.credentials, page.who?.credentials),
    },
    mission: {
      ...defaults.mission,
      ...(page.mission || {}),
      headingLines: page.mission?.headingLines || defaults.mission.headingLines,
      cards: mergeList(defaults.mission.cards, page.mission?.cards),
    },
    values: {
      ...defaults.values,
      ...(page.values || {}),
      tabs: mergeList(defaults.values.tabs, page.values?.tabs),
    },
    approach: { ...keepImageField(defaults.approach, page.approach), body: keepBlocks(page.approach?.body, defaults.approach.body) },
    team: keepImageField(defaults.team, page.team),
    teamCta: { ...defaults.teamCta, ...(page.teamCta || {}), body: keepBlocks(page.teamCta?.body, defaults.teamCta.body) },
  };
}

export function mergeCapabilitiesPageData(value?: Partial<CapabilitiesPageData> | null): CapabilitiesPageData {
  const page = value || {};
  const defaults = defaultCapabilitiesPageData;
  return {
    ...defaults,
    ...page,
    hero: { ...keepImageField(defaults.hero, page.hero), body: keepBlocks(page.hero?.body, defaults.hero.body) },
    outcomes: { ...keepImageField(defaults.outcomes, page.outcomes), body: keepBlocks(page.outcomes?.body, defaults.outcomes.body) },
    workflow: {
      ...keepImageField(defaults.workflow, page.workflow),
      body: keepBlocks(page.workflow?.body, defaults.workflow.body),
      cta: page.workflow?.cta?.label && page.workflow?.cta?.href ? page.workflow.cta : defaults.workflow.cta,
    },
    details: mergeCapabilityDetails(defaults.details, page.details),
  };
}

/**
 * Match hub entries by stable id, then by heading, and keep every code default
 * the document does not include. Index pairing would drop Data Activation when
 * an older four-item document is still published.
 */
function mergeCapabilityDetails(
  fallback: CapabilitiesPageData['details'],
  value?: Partial<CapabilitiesPageData['details'][number]>[] | null,
): CapabilitiesPageData['details'] {
  const incoming = Array.isArray(value) ? value.filter((item) => item && typeof item === 'object') : [];
  const used = new Set<number>();
  const idOf = (item?: { id?: string } | null) => (item?.id || '').trim();
  const matchIndex = (item: CapabilitiesPageData['details'][number]) => {
    const id = idOf(item);
    if (id) {
      const byId = incoming.findIndex((candidate, index) => !used.has(index) && idOf(candidate) === id);
      if (byId >= 0) return byId;
    }
    const heading = item.heading?.trim();
    if (heading) {
      const byHeading = incoming.findIndex((candidate, index) => !used.has(index) && candidate?.heading?.trim() === heading);
      if (byHeading >= 0) return byHeading;
    }
    return -1;
  };

  const merged = fallback.map((item) => {
    const index = matchIndex(item);
    const match = index >= 0 ? incoming[index] : undefined;
    if (index >= 0) used.add(index);
    const lead = typeof match?.lead === 'string' ? match.lead.trim() : '';
    return {
      ...item,
      ...(match || {}),
      lead: lead || item.lead,
      body: keepBlocks(match?.body, item.body),
      image: match?.image ?? item.image,
      imageAlt: match?.imageAlt ?? item.imageAlt,
      cta: match?.cta?.label && match?.cta?.href ? { ...item.cta, ...match.cta } : item.cta,
    };
  });

  incoming.forEach((item, index) => {
    if (!item || used.has(index)) return;
    const lead = typeof item.lead === 'string' ? item.lead.trim() : '';
    merged.push({
      ...item,
      lead: lead || undefined,
      body: keepBlocks(item.body, undefined),
    });
  });

  return merged;
}

export function mergeCapabilityDetailPageData(
  fallback: CapabilityDetailPageData,
  value?: Partial<CapabilityDetailPageData> | null,
): CapabilityDetailPageData {
  const page = value || {};
  return {
    ...fallback,
    ...page,
    hero: { ...keepImageField(fallback.hero, page.hero), body: keepBlocks(page.hero?.body, fallback.hero.body) },
    split: fallback.split || page.split ? { ...keepImageField((fallback.split || {}) as RichSection & ImageField, page.split), body: keepBlocks(page.split?.body, fallback.split?.body) } : undefined,
    statement: fallback.statement || page.statement ? { ...(fallback.statement || {}), ...(page.statement || {}), body: keepBlocks(page.statement?.body, fallback.statement?.body) } : undefined,
    featureTabs: fallback.featureTabs || page.featureTabs ? { ...(fallback.featureTabs || {}), ...(page.featureTabs || {}), tabs: mergeList(fallback.featureTabs?.tabs || [], page.featureTabs?.tabs) } : undefined,
    primaryCards: fallback.primaryCards || page.primaryCards ? { ...(fallback.primaryCards || {}), ...(page.primaryCards || {}), cards: mergeList(fallback.primaryCards?.cards || [], page.primaryCards?.cards) } : undefined,
    secondarySplit: fallback.secondarySplit || page.secondarySplit ? { ...keepImageField((fallback.secondarySplit || {}) as RichSection & ImageField, page.secondarySplit), body: keepBlocks(page.secondarySplit?.body, fallback.secondarySplit?.body) } : undefined,
    secondaryCards: fallback.secondaryCards || page.secondaryCards ? { ...(fallback.secondaryCards || {}), ...(page.secondaryCards || {}), cards: mergeList(fallback.secondaryCards?.cards || [], page.secondaryCards?.cards) } : undefined,
    logoMarquee: fallback.logoMarquee || page.logoMarquee ? { ...(fallback.logoMarquee || {}), ...(page.logoMarquee || {}), logos: mergeList(fallback.logoMarquee?.logos || [], page.logoMarquee?.logos) } : undefined,
    cta: fallback.cta || page.cta ? { ...(fallback.cta || {}), ...(page.cta || {}), body: keepBlocks(page.cta?.body, fallback.cta?.body) } : undefined,
  };
}

export const defaultAboutPageData: AboutPageData = {
  seoTitle: 'About FoundSM | An Enterprise Paid Media Agency',
  seoDescription: 'Founded in 2006, FoundSM helps enterprise brands achieve consistent, measurable growth through trusted partnerships and precision media execution.',
  canonicalUrl: 'https://foundsm.com/about-us',
  hero: {
    heading: 'Built for Paid Media Performance',
    body: [
      block('FoundSM is a full-service data engineering agency that leverages advanced analytics to drive smart, paid media strategies. By integrating data-driven insights, strategy and paid media execution under one roof, we deliver customized solutions that generate high-intent leads and measurable results.'),
      block("Our team values transparency, accountability, and innovative problem solving. That's why many of our clients have stuck with us for more than a decade."),
    ],
    image: '/images/pages/about-us/hero-about-1.webp',
    imageAlt: 'FoundSM team members',
  },
  who: {
    eyebrow: 'EST. 2006',
    heading: 'Who We Are',
    body: [
      block('Our company was founded in 2006 by Julie Warnecke - the fourth employee on the Google Ads team. Based in the suburbs of Indianapolis, Indiana, Found has grown to include more than 50 employees - including three former Googlers - across 12 states.'),
    ],
    subheading: "We're Also:",
    image: '/images/pages/about-us/whoweare.webp',
    imageAlt: 'Found Search Marketing team members collaborating',
    credentials: [
      { image: '/images/pages/about-us/google-partner.png', alt: 'Google Partner badge', text: 'Certified in many Google marketing products' },
      { image: '/images/pages/about-us/ibj.png', alt: 'Indianapolis Business Journal Top 25 List 2026 badge', text: 'Named one of the largest Marketing Firms in Indianapolis' },
      { image: '/images/pages/about-us/wbe-digital-badge.svg', alt: 'Women-Owned Business Enterprise badge', text: 'Independently owned, certified Women-Owned Business' },
      { image: '/images/pages/about-us/indiana.png', alt: 'Indiana badge', text: 'Multiple winners of Best Places to Work awards' },
    ],
  },
  mission: {
    eyebrow: 'Guided By Our Mission',
    headingLines: ['Scale Smarter, Move Faster,', 'Grow Together'],
    cards: [
      { title: 'Smarter', icon: '/images/pages/about-us/icon-smarter.svg', body: [block('by leveraging cutting-edge technology, first-party data, and custom methodologies to drive measurable business impact.')] },
      { title: 'Faster', icon: '/images/pages/about-us/icon-faster.svg', body: [block('by providing full-service paid media solutions, from campaign strategy and execution to high-performing ads and landing pages that convert.')] },
      { title: 'Together', icon: '/images/pages/about-us/icon-together.svg', body: [block('by sitting on the same side of the table as our clients, while empowering our team to thrive, collaborate, and grow alongside them.')] },
    ],
  },
  values: {
    eyebrow: 'Our Values',
    heading: 'Rooted In Our Values',
    tabs: [
      { id: 'client-aligned', title: 'Client Aligned', icon: '/images/pages/about-us/icon-about-tab1.svg', image: '/images/pages/about-us/about-tab3.webp', body: [block('We are more than partners - we sit on the same side of the table. We work alongside our clients, driven by trust, shared goals, and a commitment to long-term growth.')], imageAlt: 'Client Aligned' },
      { id: 'challenge-assumptions', title: 'Challenge Assumptions', icon: '/images/pages/about-us/icon-about-tab2.svg', image: '/images/pages/about-us/about-tab2.webp', body: [block('We encourage our team, agency, and clients to question the status quo. Innovation starts with curiosity - and better outcomes come from testing, learning, and evolving together.')], imageAlt: 'Challenge Assumptions' },
      { id: 'own-outcome', title: 'Own The Outcome', icon: '/images/pages/about-us/icon-about-tab3.svg', image: '/images/pages/about-us/about-tab1.webp', body: [block('We focus on what works, measure what matters, and are committed to quality and doing things the right way for our clients - always for the growth of our team and agency.')], imageAlt: 'Own The Outcome' },
      { id: 'scale-intent', title: 'Scale With Intent', icon: '/images/pages/about-us/icon-about-tab4.svg', image: '/images/pages/about-us/about-tab4.webp', body: [block('Smart growth is shared growth. Our strategies are built to drive measurable, sustainable impact - for our clients, for our agency, and for the people who make it happen.')], imageAlt: 'Scale With Intent' },
    ],
  },
  approach: {
    eyebrow: 'Custom Playbooks',
    heading: 'Our Proven Approach',
    body: [block("First-party data. Custom playbooks. Automation. Innovative bid strategies. Bespoke dashboards. Our approach combines all of these things and more to create a self-reinforcing optimization cycle that gives us the complete picture of your paid media ecosystem. It's all about turning your data into better insights - and more clicks into more customers.")],
    image: '/images/pages/about-us/about-approach.webp',
    imageAlt: 'Found Search Marketing planning process',
    cta: { label: 'See What Makes Us Unique', href: '/our-approach/' },
  },
  team: {
    eyebrow: 'Client-First',
    heading: 'Meet The Team',
    image: '/images/pages/about-us/about-team.webp',
    imageAlt: 'The FoundSM team',
  },
  teamCta: {
    body: [
      block("Over nearly two decades, our agency has grown substantially. The reason is our team - they're among the best in the world at what they do. That's because we're client-first thinkers. We move fast - but always with intention. We focus on working smarter, while executing through the minutia. We put our egos in the back seat. And we love what we do."),
      block('We also work together seamlessly for the benefit of our clients - a big reason many of our team members stay for five or even ten-plus years.'),
    ],
    cta: { label: 'Meet the Team', href: '/team/' },
  },
};

export const defaultCapabilitiesPageData: CapabilitiesPageData = {
  seoTitle: 'Capabilities | FoundSM | Enterprise Paid Media Agency',
  seoDescription: 'FoundSM pairs deep channel expertise with advanced analytics and agile strategy — a growth system built around your business, not a service menu.',
  canonicalUrl: 'https://foundsm.com/capabilities/',
  robots: 'index, follow',
  hero: {
    heading: 'Smart Data. Smarter Media. Scalable Growth.',
    body: [block('FoundSM is structured to be both strategic and agile, combining deep media channel expertise with expert talent and leading-edge tools.')],
    image: '/images/pages/capabilities/capi-eye.webp',
    imageAlt: 'Performance marketing strategy detail',
  },
  outcomes: {
    eyebrow: 'Our Capabilities',
    heading: 'Outcomes that Outperform.',
    body: [
      block('We build smart, custom systems for performance marketing by combining first-party data with our proven approach. That starts with a custom playbook where we map solutions tied directly to business outcomes. This includes development of initial KPIs and is our foundation for planning. We also create different versions for launch, expansion, and efficiency - always taking into account factors like brand strength, demand, revenue, profitability, and opportunity cost.'),
      block('We handle every aspect of your performance lead generation ecosystem, making sure strategy and execution are always aligned.'),
      block('Every engagement starts with a custom playbook that maps solutions to business outcomes and sets the first KPIs. We build versions for launch, expansion and efficiency, weighing brand strength, demand, revenue, profitability and opportunity cost.'),
    ],
    image: '/images/pages/capabilities/capibilities-mary-jake.webp',
    imageAlt: 'FoundSM team members collaborating',
  },
  workflow: {
    heading: 'There are no silos here. Every practice runs as one connected system.',
    body: [block('Paid media, data intelligence and performance creative work as one team, and that team works inside yours: across your functions, your systems and your workflows, so strategy and execution stay aligned.')],
    cta: { label: 'See how we work', href: '/our-approach/' },
    image: '/images/pages/capabilities/performance-media-ecosystem.webp',
    imageAlt: 'Found Performance Media Ecosystem',
  },
  details: [
    {
      id: 'data',
      heading: 'Data, Reporting & Analytics',
      lead: 'Do you have multiple data sources to connect? Or multiple CRMs? No problem.',
      body: [block('Do you have multiple data sources to connect? Or multiple CRMs? No problem.'), block("For us, analytics and reporting go beyond tracking paid media, and everything we build is uniquely customized to your business goals, data, and workflows. No templates or generic dashboards. From attribution models to automated scripts, we help your team understand what's happening, why, and what to do next.")],
      cta: { label: 'Connect Data to Outcomes', href: '/capabilities/data-analytics/' },
      image: '/images/pages/capabilities/capi-cactus.webp',
      imageAlt: 'Cactus detail',
    },
    {
      id: 'activation',
      heading: 'Data Activation',
      lead: "In today's AI marketing landscape, data is your most valuable asset yet many companies are not using it to its full potential.",
      body: [block("In today's AI marketing landscape, data is your most valuable asset yet many companies are not using it to its full potential. FoundSM brings your first-party customer data directly to the ad platforms where growth happens, creating a continuous feedback loop that improves targeting, reduces wasted spend, and engineers revenue.")],
      cta: { label: 'Connect the data', href: '/capabilities/data-activation/' },
      image: '/images/pages/data-activation/kitchen-island_1250px.webp',
      imageAlt: 'Found Search Marketing team member in a meeting',
    },
    {
      id: 'paid',
      heading: 'Paid Media',
      lead: "We don't just manage campaigns. We engineer ecosystems.",
      body: [block("We don't just manage campaigns. We engineer ecosystems.\nOur team brings 20+ years of performance experience and a clear view on how to structure, optimize, and scale lead gen across platforms, all while finding new channels for experimentation and growth. Whether you need to diversify your portfolio or double down on what's working, we'll help you reduce risk, maximize efficiency, and push performance further.")],
      cta: { label: "Let's Scale Smarter", href: '/capabilities/paid-media/' },
      image: '/images/pages/capabilities/capi-typing.webp',
      imageAlt: 'Paid media work in progress',
    },
    {
      id: 'creative',
      heading: 'Performance Creative & CRO',
      lead: 'Performance creative bridges the gap between storytelling and sales.',
      body: [block("Performance creative bridges the gap between storytelling and sales. We design motion graphics, ad creative, and landing pages that don't just look good - they drive traffic and conversions. Everything we do is tested and built with intention: messaging tailored to your audience, strategic rapid experimentation, visuals designed specifically for the platform, and performance that keeps improving.")],
      cta: { label: 'Creative Ads That Convert', href: '/capabilities/performance-creative/' },
      image: '/images/pages/capabilities/capi-uiux.webp',
      imageAlt: 'UI and UX design work',
    },
    {
      id: 'ai',
      heading: 'AI, Inside Every Practice.',
      body: [
        block('Every practice above runs with AI in it, and none of them is run by it. Platform automation earns budget only after it is tested on live accounts with guardrails on copy, spend and brand. Models review every account daily and flag what changed before anyone opens a report. Creative is classified and tested faster than a team could manage by hand.'),
        block('What the automation surfaces, a named senior person decides on. That is where our time goes, and it is why the people on your account can think instead of watch.'),
      ],
      cta: { label: 'Explore AI & Automation', href: '/ai/' },
      image: '/images/pages/paid-media/tab-art-bid.webp',
      imageAlt: 'Circuit board with the Found magnifier mark',
    },
  ],
};

export const defaultCapabilityDetailPages: Record<string, CapabilityDetailPageData> = {
  dataActivation: {
    seoTitle: 'Data Activation | Found Search Marketing',
    seoDescription: 'Found Search Marketing brings your first-party customer data directly to the ad platforms where growth happens, creating a continuous feedback loop that improves targeting, reduces wasted spend, and scales qualified lead generation.',
    canonicalUrl: 'https://foundsm.com/capabilities/data-activation',
    hero: { heading: 'Activate Your Customer Data To Actually Drive Revenue', body: [block("In today's AI marketing landscape, data is your most valuable asset yet many companies are not using it to its full potential. FoundSM brings your first-party customer data directly to the ad platforms where growth happens, creating a continuous feedback loop that improves targeting, reduces wasted spend, and engineers revenue.")], image: '/images/pages/data-activation/kitchen-island_1250px.webp', imageAlt: 'Found Search Marketing team member in a meeting' },
    primaryCards: { title: "What we’ll do", cards: [
      { title: 'Connect your first party data to ad platforms' },
      { title: 'Transform your fragmented customer data into a single, actionable source that powers every campaign' },
      { title: 'Make your data work for you 24/7 – continually updating audiences, refining targeting, and improving performance behind the scenes' },
      { title: 'Modernize your data to take advantage of the ever changing marketing world' },
      { title: 'Build upon the AI systems already driving these platforms, ensuring the algorithms are learning from your real customer insights, not generic lookalike data' },
    ] },
    statement: { lead: "Why It's Needed", body: [
      block("In today's AI-driven marketing world, your product, data, and creative are what truly set you apart. We're moving away from a time when marketers could manually tweak campaigns, handpick audiences, and rely on human judgment to outperform the competition."),
      block("AI and automation now drive performance, but their success depends entirely on the quality of the data they're given. If the system is fed incomplete, outdated or misaligned information, it will optimize toward the wrong outcomes, wasting ad spend and missing high-value opportunities."),
      block("Found solves this by bringing together first-party data and insights from across your organization into one centralized, actionable system. This unified data feeds directly into ad platforms, powering advanced targeting, better lead quality, and more efficient scaling."),
      block("Through Found's proven process, we pull valuable data from every corner of your business to fuel smarter automation, reduce waste, and create a foundation for continuous, AI-powered growth."),
    ] },
    cta: { title: "Let's Unlock Your Data's Potential", body: [block("In a world where everyone uses AI and data, it's too risky to fly blind. Clean, connected data fueling your systems and paid media is the only path to smarter growth. That's what we deliver.")], cta: { label: "Let's Chat Data", href: 'https://foundsm.com/dataconnect/' } },
  },
  dataIntelligence: {
    seoTitle: 'Data & Analytics | Found Search Marketing',
    seoDescription: "Data sits at the core of our operations. From powering your CRM, to feeding downstream systems, it\u2019s used to inform channel mixes, create audience models and more. Your data lives everywhere. We bring it together: cross-platform, API-driven, and unified into a single view.",
    canonicalUrl: 'https://foundsm.com/capabilities/data-analytics',
    hero: { heading: 'Transform Complex Data Into Growth', body: [block("Data sits at the core of our operations. From powering your CRM, to feeding downstream systems, it\u2019s used to inform channel mixes, create audience models and more. Your data lives everywhere. We bring it together: cross-platform, API-driven, and unified into a single view.")], image: '/images/pages/data-intelligence/capi-cactus.webp', imageAlt: '' },
    split: { heading: 'How We Work', body: [block("Our Data Intelligence team serves as a catalyst to paid media and creative solutions, ensuring campaigns are built on accuracy, agility, and insight. Certified in Google Analytics and Google Cloud, our DI specialists integrate seamlessly with client systems, whether it\u2019s IT, compliance, or sales, to ensure data integrity and alignment on what matters most. Our platform-agnostic approach allows us to easily adapt to your tools and workflows to create clarity, speed, and confidence in every move.")], image: '/images/pages/data-intelligence/ecosystem.webp', imageAlt: 'image-12-sm' },
    primaryCards: { title: 'Your Data + Our Intelligence', subtitle: 'Let Found unlock the potential of your data.', cards: [
      { title: 'Discovery, Audit & Analysis', body: [block('The process begins by mapping your entire data landscape to get the full picture of your business. Then, we perform an in-depth analysis of your tech stack to uncover insights that drive clear recommendations and implementation plans.')], icon: '/images/pages/data-intelligence/icon-discovery.svg' },
      { title: 'Tagging & Tracking', body: [block("To ensure maximum measurement durability, our team configures the tracking and validates every event and conversion. Whether it\u2019s deploying scripts through GTM or building accurate tracking parameters back to your CRM, we\u2019ll ensure your downstream outcomes are connected to marketing data.")], icon: '/images/pages/data-intelligence/icon-tagging.svg' },
      { title: 'Engineering Audience Models', body: [block("We don\u2019t just use data to activate campaigns; we engineer high-intent audience models that uncover your most valuable customers with precision. Those audiences are activated across channels to drive efficiency, relevance and growth.")], icon: '/images/pages/data-intelligence/icon-audience.svg' },
      { title: 'Customized Solutions & Reporting', body: [block('We create customized solutions for you and your stakeholders, so each report or dashboard speaks your language and tells a clear story based on your business goals. From clicks to downstream metrics, our expertise pulls your data into one clear, powerful view.')], icon: '/images/pages/data-intelligence/icon-reporting.svg' },
      { title: 'Platform Agnostic', body: [block('We specialize in leveraging APIs that connect disparate, complex data sources into one unified view, no matter the platform or quantity of data sources. Our team is fluent across platforms, working within your existing stack to drive results.')], icon: '/images/pages/data-intelligence/icon-platform.svg' },
      { title: 'Privacy, Security & Governance', body: [block('As a certified OneTrust partner, our team has a strategic understanding of how privacy impacts your marketing. By partnering with Found, you gain a trusted advisor that will help you stay compliant, and turn privacy into a competitive advantage.')], icon: '/images/pages/data-intelligence/icon-privacy.svg' },
    ] },
    logoMarquee: { logos: [
      { image: '/images/pages/data-intelligence/logo-dynamics.svg', alt: 'Dynamics 365' },
      { image: '/images/pages/data-intelligence/logo-funnel.svg', alt: 'Funnel' },
      { image: '/images/pages/data-intelligence/logo-google-analytics.svg', alt: 'Google Analytics' },
      { image: '/images/pages/data-intelligence/logo-google-bigquery.svg', alt: 'Google BigQuery' },
      { image: '/images/pages/data-intelligence/logo-looker.svg', alt: 'Looker' },
      { image: '/images/pages/data-intelligence/logo-onetrust.svg', alt: 'OneTrust' },
      { image: '/images/pages/data-intelligence/logo-google-marketing-platform.svg', alt: 'Google Marketing Platform Certified' },
      { image: '/images/pages/data-intelligence/logo-salesforce.svg', alt: 'Salesforce' },
      { image: '/images/pages/data-intelligence/logo-vertex-ai.svg', alt: 'Vertex AI' },
      { image: '/images/pages/data-intelligence/logo-vertex-ai-icon.svg', alt: 'Vertex AI' },
      { image: '/images/pages/data-intelligence/logo-google-cloud-partner.svg', alt: 'Google Cloud Partner' },
    ] },
    secondarySplit: { heading: 'Getting the Most From Advanced Analytics & AI', body: [block('We go beyond dashboards, leveraging a variety of tools to:')], image: '/images/pages/data-intelligence/ai-chip-sm.webp', imageAlt: '' },
    secondaryCards: { cards: [
      { title: 'Detect anomalies', body: [block('in real time, enabling rapid media adjustments.')] },
      { title: 'Run predictive models', body: [block('for customer behavior.')] },
      { title: 'Perform causality analysis', body: [block('that pinpoints which tactics are getting the best results.')] },
      { title: 'Prove ROI,', body: [block('tying marketing performance directly to business outcomes.')] },
    ] },
    cta: { title: 'Your data gives YOU unlimited potential.', body: [block('Find out how we can work together to leverage the power of your data to generate consistent, predictable revenue for your business.')], cta: { label: "Let\u2019s Connect Data to Outcomes", href: '/contact-us/' } },
  },
  paidMedia: {
    seoTitle: 'Paid Media | Found Search Marketing',
    seoDescription: 'Paid search, social, display, and programmatic engineered as one system — Found blends your data with deep channel expertise to convert higher-quality leads.',
    canonicalUrl: 'https://foundsm.com/capabilities/paid-media',
    hero: { heading: 'Achieve the Perfect Mix of Paid Media', body: [block('Like a great cup of coffee, creating the ideal blend of paid media strategy requires true expertise. Our ability to engineer paid media solutions that convert higher-quality leads, eliminate waste, and drive consistent revenue growth is unmatched.'), block('Blending your data with our comprehensive understanding of the most effective paid media strategy delivers efficiency and continually improves your business outcomes.')], image: '/images/pages/paid-media/coffee-blend.webp', imageAlt: 'Coffee beans blended with Found Search Marketing paid media visuals' },
    split: { eyebrow: 'Integrated System', heading: 'How We Work', body: [block("At Found Search Marketing, Paid Media is far more than campaign management. It's the strategic core of an integrated system that works in lockstep with Data Intelligence, Landing Pages, and Performance Creative. Together, this ecosystem informs bid strategies, engineers audience models, drives creative and landing page testing, and refines channel mix to optimize marketing spend and drive profitable growth.")], image: '/images/pages/capabilities/performance-media-ecosystem.webp', imageAlt: 'Found Search Marketing paid media ecosystem diagram' },
    featureTabs: { idPrefix: 'paid-media-capabilities', tabs: [
      { title: 'Platform Mastery and Experimentation', body: [block("We don't just do what's worked in the past. Our team is always learning and testing every ad platform's latest features to find the best use cases.")], icon: '/images/pages/paid-media/tab-icon-platform.png', image: '/images/pages/paid-media/tab-art-platform.webp', imageAlt: 'Platform mastery and experimentation illustration' },
      { title: 'Data-Driven Bid Strategies', body: [block('From target-ROAS to Advantage+ bidding, strategies are intentionally crafted based on your specific business goals to balance volume with efficiency.')], icon: '/images/pages/paid-media/tab-icon-bid.png', image: '/images/pages/paid-media/tab-art-bid.webp', imageAlt: 'Data-driven bid strategy illustration' },
      { title: 'Cross-Channel Synergy', body: [block('We use data from each channel to inform the next, ensuring your customers see the right message at the right moment. By treating every platform as an interconnected engine, your media mix continuously optimizes to maximize returns.')], icon: '/images/pages/paid-media/tab-icon-synergy.png', image: '/images/pages/paid-media/tab-art-synergy.webp', imageAlt: 'Cross-channel synergy illustration' },
      { title: 'Transparent Reporting and Rapid Iteration', body: [block('Performance scorecards, dashboards, and real-time monitoring tools keep us aligned on spend, CPL, downstream performance, and more, allowing our team to quickly adapt while your team has visibility into performance.')], icon: '/images/pages/paid-media/tab-icon-reporting.png', image: '/images/pages/paid-media/tab-art-reporting.webp', imageAlt: 'Transparent reporting and rapid iteration illustration' },
    ] },
    primaryCards: { eyebrow: 'Media Mix', title: 'Maximize Impact Across the Full Customer Journey', subtitle: 'Found creates a diverse media mix that builds awareness, nurtures interest, and captures intent at the right moment.', cards: [
      { title: 'Paid Search', lead: 'Reach qualified prospects the moment they signal intent.', body: [block('By combining smart data engineering, value-based bidding, and first-party data, we design search strategies that maximize your investment and reach the right prospects at the most impactful point in their research process.')], icon: '/images/pages/paid-media/icon-paid-search.png' },
      { title: 'Paid Social', lead: 'Drive consideration and engagement across key platforms.', body: [block('Paid social can offset rising paid search costs, generate awareness, and help create demand. Layered audiences and creative tests help us identify the ads that drive performance.')], icon: '/images/pages/paid-media/icon-paid-social.png' },
      { title: 'Display', lead: 'Keep your brand top-of-mind and create demand during the research phase.', body: [block('We look beyond last-click attribution to understand the role display has on search and the broader customer journey, then tie every adjustment back to your data.')], icon: '/images/pages/paid-media/icon-display.png' },
      { title: 'Programmatic', lead: 'Expand your reach with precision on programmatic networks and native platforms.', body: [block('Audience-based bid multipliers, frequency capping, and dynamic creative optimization help control ad fatigue and scale efficiently, with every adjustment informed by data.')], icon: '/images/pages/paid-media/icon-programmatic.png' },
    ] },
    secondaryCards: { eyebrow: 'First-Party Data', title: 'Advanced Analytics & AI', subtitle: "Found's Paid Media and Data Intelligence teams work hand-in-hand to leverage first-party data, media mix modeling, and real-time performance alerts.", cards: [
      { title: 'Attribution & Media Mix Modeling', body: [block("Using a powerful tech stack guided by our team's expertise, we identify what's working and reallocate budgets to the initiatives driving the strongest outcomes.")], icon: '/images/pages/paid-media/icon-attribution.svg' },
      { title: 'AI-Driven Optimization', body: [block('We use AI-driven optimization to detect outliers in CPC and conversion rate, triggering automated bid adjustments before costs spiral.')], icon: '/images/pages/paid-media/icon-optimization.svg' },
      { title: 'Predictive Forecasting', body: [block('Our projections help you anticipate spend pacing and ROI, so you can hit targets without guesswork.')], icon: '/images/pages/paid-media/icon-forecasting.svg' },
    ] },
    cta: { title: 'Make every paid media dollar count.', body: [block("With our paid media expertise, you'll never wonder if your budget is working optimally, because you'll see exactly how every dollar is being spent and driving growth.")], cta: { label: "Let's Talk Paid Media", href: '/contact-us/' } },
    logoMarquee: { logos: [
      { image: '/images/pages/paid-media/google-ads-4.png', alt: 'Google Ads partner badge' },
      { image: '/images/pages/paid-media/google-ads-1.png', alt: 'Google Ads logo' },
      { image: '/images/pages/paid-media/google-ads-2.png', alt: 'Google Ads certification badge' },
      { image: '/images/pages/paid-media/google-ads-3.png', alt: 'Google Ads certification wordmark' },
      { image: '/images/pages/paid-media/google-ads-5.png', alt: 'Google Ads search badge' },
      { image: '/images/pages/paid-media/google-ads-6.png', alt: 'Google Ads display badge' },
      { image: '/images/pages/paid-media/google-ads-7.png', alt: 'Google Ads shopping badge' },
      { image: '/images/pages/paid-media/google-ads-8.png', alt: 'Google Ads video badge' },
    ] },
  },
  performanceCreative: {
    seoTitle: 'Performance Creative | Found Search Marketing',
    seoDescription: 'Found’s Performance Creative and CRO teams pair fast-track creative with data-backed testing to turn paid media clicks into conversions and customers.',
    canonicalUrl: 'https://foundsm.com/capabilities/performance-creative',
    hero: { heading: 'Make Every Interaction Count.', body: [block('Our Performance Creative and CRO teams have one goal: transform prospects into customers. We understand the impact creative can have on CPL and your bottom line.'), block("It's not just about looking good. It's about making data-based decisions that optimize your investment. Creative and landing pages are powerful levers to improve performance, drive efficiencies, and control costs.")], image: '/images/pages/performance-creative/hero-tr-sketch.webp', imageAlt: '' },
    split: { heading: 'How We Work', body: [block('At Found, Performance Creative is where strategy meets storytelling. Our Creative and CRO teams collaborate closely with Paid Media and Data Intelligence to ensure every concept, variation, and landing page is informed by real-time data and optimized for measurable results. You have a significant investment in paid media, and we optimize each touch point to reduce CPL and improve CVR. We built our team to fast-track creative and landing page production specifically for paid media campaigns.')], image: '/images/pages/performance-creative/performance-creative-ecosystem.png', imageAlt: 'Performance media ecosystem diagram' },
    featureTabs: { idPrefix: 'performance-creative-methods', tabs: [
      { title: 'Understanding the "Why"', body: [block('We love digging into metrics and session behavior. From heat maps, click paths, and funnel drop-off points, all of these help us better understand your audiences, their motivations and what moves them down the funnel.')], icon: '/images/pages/performance-creative/icon-why.svg', image: '/images/pages/performance-creative/tab-question.webp', imageAlt: 'Understanding the "Why"' },
      { title: 'Agile Motion and Media Design', body: [block('No months-long VFX shoots here. We specialize in fast-tracked creative that has one goal - perform. Our team creates images, videos, and landing pages in days or hours, not weeks. Our project managers plug in with your internal team so you have full visibility and can review and approve all assets.')], icon: '/images/pages/performance-creative/icon-agile.svg', image: '/images/pages/performance-creative/tab-colorwave.webp', imageAlt: 'Agile Motion and Media Design' },
      { title: 'Data-Backed Iteration', body: [block('Using innovative tools that include eye-tracking and scroll-map data, we validate creative and page tweaks in real time. Each test is measured, refined, and expanded according to results.')], icon: '/images/pages/performance-creative/icon-iteration.svg', image: '/images/pages/performance-creative/tab-lightbeams.webp', imageAlt: 'Data-Backed Iteration' },
      { title: 'Fast-Track Creative and Testing', body: [block("Found's Performance Creative Team combines inventive motion design, data-driven landing page builds and conversion rate optimization into one seamless workflow. While we are no stranger to creative sprints, we hold brand safety and compliance to the highest standards.")], icon: '/images/pages/performance-creative/icon-testing.svg', image: '/images/pages/performance-creative/tab-computer.webp', imageAlt: 'Fast-Track Creative and Testing' },
    ] },
    secondarySplit: { heading: 'End to End Experience Design', body: [block('Our team has a detailed understanding of landing page UX/UI and how to use it to drive action, not just get attention. By incorporating CRO best practices, compliance intelligence, and data, we build landing pages that convert.')], image: '/images/pages/performance-creative/creative-sketch2.webp', imageAlt: '' },
    primaryCards: { cards: [
      { title: 'Data-Led Page Builds', body: [block('We design around proven CRO principles with your goals top of mind, while measuring every scroll, click, and drop-off.')] },
      { title: 'Iterative Improvements', body: [block('Form fields, button colors, and countless details are refined through rapid A/B cycles and multivariate testing to fuel continuous conversion gains.')] },
      { title: 'Root-Cause Analysis', body: [block('Using session recordings, click maps, and funnel insights, we identify points of hesitation on your landing page and eliminate friction to boost conversions.')] },
    ] },
  },
};
