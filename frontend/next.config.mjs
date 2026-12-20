/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [{ protocol: "https", hostname: "storage.motionflare.ai" }],
  },
  // Keep the tree clean: no auto-generated AGENTS.md or upgrade reminders.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
