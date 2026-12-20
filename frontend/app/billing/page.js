import { CreditCard } from "lucide-react";
import PlaceholderPage from "@/components/layout/PlaceholderPage";
import { COMING_SOON } from "@/components/layout/data/navigation";

export const metadata = { title: "Billing" };

export default function Page() {
  return <PlaceholderPage icon={CreditCard} {...COMING_SOON.billing} />;
}
