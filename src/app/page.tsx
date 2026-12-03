import {
  Developers,
  Features,
  FinalCta,
  Footer,
  Hero,
  HowItWorks,
  IntegrationsStrip,
  MarketingNav,
  Stats,
} from "@/components/marketing/sections";

export default function LandingPage() {
  return (
    <>
      <MarketingNav />
      <main>
        <Hero />
        <IntegrationsStrip />
        <HowItWorks />
        <Features />
        <Stats />
        <Developers />
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
