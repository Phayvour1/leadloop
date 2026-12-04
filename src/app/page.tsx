import { Developers, FaqSection, FinalCta, Hero, HowItWorks, Numbers, PricingPreview, Routing, Scoring } from "@/components/landing/sections";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";

export default function LandingPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <Numbers />
        <HowItWorks />
        <Scoring />
        <Routing />
        <Developers />
        <PricingPreview />
        <FaqSection />
        <FinalCta />
      </main>
      <SiteFooter />
    </>
  );
}
