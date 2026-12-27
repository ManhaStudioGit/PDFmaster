import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { countTools } from "../../lib/catalog";
import { CATEGORIES } from "../../lib/categories";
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
  return {
    title: `${category.name} tools`,
    description: ready ? `${ready} ${category.name} tools that run in your browser. Your files are not uploaded.` : `${category.name} tools are coming to ManhaTools.`,
  };
}

export default async function CategoryPage({ params }: PageProps<"/tools/[category]">) {
  const category = await find(params);
  if (!category) notFound();
  return <Directory category={category.slug} />;
}
