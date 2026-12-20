import { redirect } from "next/navigation";

// Rendered per request so the browser gets a real redirect, not a cached one.
export const dynamic = "force-dynamic";

// Sign-up is not connected yet: Sign Up opens the dashboard directly.
export default function SignupPage() {
  redirect("/projects");
}
