import { categoryCrumbs, type CategorySlug, type Crumb } from "./categories";
import { SEARCH_TEXTS } from "./searchTexts";
import { FACEBOOK_URL, SITE_URL, SUPPORT_EMAIL } from "./site";
import type { Tool } from "./tools";

const ORGANIZATION = `${SITE_URL}/#organization`;
const WEBSITE = `${SITE_URL}/#website`;

const APP_KINDS: Record<CategorySlug, string> = {
  pdf: "UtilitiesApplication", image: "MultimediaApplication", video: "MultimediaApplication",
  audio: "MultimediaApplication", document: "UtilitiesApplication", ai: "UtilitiesApplication",
};

export function breadcrumbs(crumbs: Crumb[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map(({ name, href }, index) => ({ "@type": "ListItem", position: index + 1, name, item: `${SITE_URL}${href}` })),
  };
}

/** The website and who makes it. */
export const siteData = [
  {
    "@type": "Organization", "@id": ORGANIZATION, name: "ManhaTools", url: SITE_URL, logo: `${SITE_URL}/icons/icon-512.png`,
    email: SUPPORT_EMAIL, slogan: "All your tools. One platform.", sameAs: [FACEBOOK_URL],
    parentOrganization: { "@type": "Organization", name: "Manha Studio", url: "https://manhastudio.com" },
  },
  { "@type": "WebSite", "@id": WEBSITE, name: "ManhaTools", url: SITE_URL, inLanguage: "en", publisher: { "@id": ORGANIZATION } },
];

export function toolData(tool: Tool) {
  const url = `${SITE_URL}${tool.href}`;
  return [
    {
      "@type": "WebApplication", "@id": `${url}#app`, name: `ManhaTools ${tool.name}`, url, description: SEARCH_TEXTS[tool.href].description,
      applicationCategory: APP_KINDS[tool.category], operatingSystem: "Any", browserRequirements: "Needs JavaScript and an up-to-date browser",
      offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
      publisher: { "@id": ORGANIZATION }, isPartOf: { "@id": WEBSITE },
    },
    breadcrumbs([...categoryCrumbs(tool.category), { name: tool.name, href: tool.href }]),
  ];
}

export function listData(name: string, href: string, tools: Tool[]) {
  return {
    "@type": "CollectionPage", name, url: `${SITE_URL}${href}`, isPartOf: { "@id": WEBSITE },
    mainEntity: {
      "@type": "ItemList", numberOfItems: tools.length,
      itemListElement: tools.map((tool, index) => ({ "@type": "ListItem", position: index + 1, name: tool.name, url: `${SITE_URL}${tool.href}` })),
    },
  };
}
