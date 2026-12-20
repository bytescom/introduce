import LandingPage from "@/features/landing/LandingPage";
import { pickShowcase } from "@/features/landing/data/showcase";

// The video grid is drawn fresh on every load, so the page renders per request.
export const dynamic = "force-dynamic";

export default function HomePage() {
  return <LandingPage initialShowcase={pickShowcase()} />;
}
