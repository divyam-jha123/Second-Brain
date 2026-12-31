import { Hero } from "./landing/Hero";
import { LibrarySection } from "./landing/LibrarySection";
import { HowItWorks } from "./landing/HowItWorks";
import { WeeklyEmail } from "./landing/WeeklyEmail";
import { ShareSection } from "./landing/ShareSection";
import { Pricing } from "./landing/Pricing";
import { Faq } from "./landing/Faq";
import { ClosingCTA } from "./landing/ClosingCTA";
import { LandingFooter } from "./landing/LandingFooter";
import "./landing/landing.css";

/** The signed-out home page. */
export const BrainExpoLanding = () => (
  <div className="lp">
    <Hero />
    <LibrarySection />
    <HowItWorks />
    <WeeklyEmail />
    <ShareSection />
    <Pricing />
    <Faq />
    <ClosingCTA />
    <LandingFooter />
  </div>
);
