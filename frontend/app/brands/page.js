import { Palette } from "lucide-react";
import PlaceholderPage from "@/components/layout/PlaceholderPage";
import { COMING_SOON } from "@/components/layout/data/navigation";

export const metadata = { title: "Brands" };

export default function Page() {
  return <PlaceholderPage icon={Palette} {...COMING_SOON.brands} />;
}
