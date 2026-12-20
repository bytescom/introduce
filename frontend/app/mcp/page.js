import { Plug } from "lucide-react";
import PlaceholderPage from "@/components/layout/PlaceholderPage";
import { COMING_SOON } from "@/components/layout/data/navigation";

export const metadata = { title: "MCP" };

export default function Page() {
  return <PlaceholderPage icon={Plug} {...COMING_SOON.mcp} />;
}
