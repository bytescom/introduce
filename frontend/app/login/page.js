import { redirect } from "next/navigation";

// Rendered per request so the browser gets a real redirect, not a cached one.
export const dynamic = "force-dynamic";

// Sign-in is not connected yet: Log in opens the dashboard directly.
export default function LoginPage() {
  redirect("/projects");
}
