import { PublicProblemCatalog } from "@/components/public/public-problem-catalog";
import { PublicSiteFooter, PublicSiteNav } from "@/components/public/public-site-nav";

export default function ExplorePage() {
  return <div className="min-h-screen bg-[#091310]"><PublicSiteNav /><PublicProblemCatalog /><PublicSiteFooter /></div>;
}
