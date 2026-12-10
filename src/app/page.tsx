import { Hero } from "@/components/home/Hero";
import { HeroRange } from "@/components/home/HeroRange";
import { Intro } from "@/components/home/Intro";
import { Story } from "@/components/home/Story";

/**
 * Home: the hero ("Rooted in history, elevated in style." over the elder artwork), then the
 * 2027 range on the table, the statement and the story (the closing Shop band was removed
 * 2026-12-10; the menu and footer lead to the shop).
 */
export default function Home() {
  return (
    <>
      <Hero />
      <HeroRange />
      <Intro />
      <Story />
    </>
  );
}
