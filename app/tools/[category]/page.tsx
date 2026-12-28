import type { Metadata } from "next";
import { notFound } from "next/navigation";
import GuideParts from "../../components/site/GuideParts";
import StructuredData from "../../components/site/StructuredData";
import { CATALOG, countTools, isReady } from "../../lib/catalog";
import { CATEGORIES, categoryCrumbs, categoryHref } from "../../lib/categories";
import { CATEGORY_TEXTS } from "../../lib/categoryGuides";
import { breadcrumbs, listData } from "../../lib/structuredData";
import Directory from "../Directory";

export function generateStaticParams() {
  return CATEGORIES.map(({ slug }) => ({ category: slug }));
}

const find = async (params: PageProps<"/tools/[category]">["params"]) => {
  const { category } = await params;
  return CATEGORIES.find(({ slug }) => slug === category);
};

export async function generateMetadata({ params }: PageProps<"/tools/[category]">): Promise<Metadata> {
  const category = await find(params);
  if (!category) return {};
  const { ready } = countTools([category.slug]);
  const { title, description } = CATEGORY_TEXTS[category.slug];
  // A list without a single ready tool would only disappoint people who search for one.
  return { title: title(ready), description, ...(ready === 0 && { robots: { index: false } }) };
}

export default async function CategoryPage({ params }: PageProps<"/tools/[category]">) {
  const category = await find(params);
  if (!category) notFound();
  const { slug, name } = category;
  const { guide } = CATEGORY_TEXTS[slug];
  const tools = CATALOG[slug].flatMap((group) => group.tools).filter(isReady);
  return (
    <>
      <StructuredData data={[listData(`${name} tools`, categoryHref(slug), tools), breadcrumbs(categoryCrumbs(slug))]} />
      <Directory category={slug} guide={guide && <GuideParts {...guide} />} />
    </>
  );
}
