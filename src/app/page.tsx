import { Mamalona, Reels } from "@/components/home/Reels";
import { Hero } from "@/components/home/Hero";
import { Menu, Featured } from "@/components/home/Menu";
import { Prize, OrderSteps, Events, Venue } from "@/components/home/Fair";
import { getCatalog } from "@/lib/catalog";

export default async function Home() {
  const { categories, products } = await getCatalog();
  return (
    <main>
      <Hero />
      <Menu categories={categories} />
      <Featured products={products} />
      <Mamalona drink={products.find((p) => p.slug === "la-mamalona")} />
      <Prize />
      <OrderSteps />
      <Events />
      <Reels products={products} />
      <Venue />
    </main>
  );
}
