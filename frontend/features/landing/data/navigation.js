/**
 * Header navigation, language list and footer link columns.
 */

export const LOGO = { src: "/logo.png", alt: "introduce", label: "introduce" };

export const PRODUCTS_MENU = [
  {
    label: "Motion",
    description: "Motion graphics videos from a link or an idea",
    href: "/features/motion",
    icon: "shapes",
  },
  {
    label: "Film",
    description: "Live-action commercials from a link or an idea",
    href: "/features/film",
    icon: "clapperboard",
  },
];

export const MORE_MENU = [
  { label: "MCP", href: "#mcp", icon: "plug", desktopOnly: true },
  { label: "Blog", href: "#blog", icon: "newspaper" },
];

export const MOBILE_MENU = [
  {
    heading: "Products",
    links: [
      { label: "Features", href: "#features" },
      { label: "Motion", href: "/features/motion" },
      { label: "Film", href: "/features/film" },
    ],
  },
  {
    heading: null,
    links: [
      { label: "Showcase", href: "#showcase" },
      { label: "Pricing", href: "#pricing" },
      { label: "MCP", href: "#mcp" },
    ],
  },
  {
    heading: "More",
    links: [
      { label: "Blog", href: "#blog" },
    ],
  },
];

export const LANGUAGES = [
  { code: "en", flag: "🇺🇸", label: "English", path: "/" },
  { code: "es", flag: "🇪🇸", label: "Español", path: "/es" },
  { code: "id", flag: "🇮🇩", label: "Bahasa Indonesia", path: "/id" },
  { code: "de", flag: "🇩🇪", label: "Deutsch", path: "/de" },
  { code: "fr", flag: "🇫🇷", label: "Français", path: "/fr" },
  { code: "it", flag: "🇮🇹", label: "Italiano", path: "/it" },
  { code: "nl", flag: "🇳🇱", label: "Nederlands", path: "/nl" },
  { code: "pl", flag: "🇵🇱", label: "Polski", path: "/pl" },
  { code: "pt-BR", flag: "🇧🇷", label: "Português", path: "/pt-BR" },
  { code: "vi", flag: "🇻🇳", label: "Tiếng Việt", path: "/vi" },
  { code: "tr", flag: "🇹🇷", label: "Türkçe", path: "/tr" },
  { code: "el", flag: "🇬🇷", label: "Ελληνικά", path: "/el" },
  { code: "ru", flag: "🇷🇺", label: "Русский", path: "/ru" },
  { code: "uk", flag: "🇺🇦", label: "Українська", path: "/uk" },
  { code: "he", flag: "🇮🇱", label: "עברית", path: "/he" },
  { code: "ar", flag: "🌐", label: "العربية", path: "/ar" },
  { code: "hi", flag: "🇮🇳", label: "हिन्दी", path: "/hi" },
  { code: "ja", flag: "🇯🇵", label: "日本語", path: "/ja" },
  { code: "ko", flag: "🇰🇷", label: "한국어", path: "/ko" },
  { code: "zh", flag: "🇨🇳", label: "简体中文", path: "/zh" },
  { code: "zh-TW", flag: "🇭🇰", label: "繁體中文", path: "/zh-TW" },
];

export const FOOTER = {
  tagline: ["Turn every idea into a video", "worth watching."],
  wordmark: "introduce",
  founderHandle: "justpankajk",
  columns: [
    {
      heading: "Product",
      links: [
        { label: "Features", href: "#features" },
        { label: "Showcase", href: "#showcase" },
        { label: "Pricing", href: "#pricing" },
        { label: "MCP", href: "#mcp" },
        { label: "Blog", href: "#blog" },
        { label: "FAQ", href: "#faq" },
      ],
    },
    {
      heading: "Use cases",
      links: [
        { label: "URL to video", href: "/url-to-video" },
        { label: "AI motion graphics generator", href: "/ai-motion-graphics-generator" },
        { label: "AI video ad generator", href: "/ai-video-ad-generator" },
        { label: "Product demo video", href: "/product-demo-video" },
        { label: "Product launch video", href: "/product-launch-video" },
        { label: "Product Hunt launch video", href: "/product-hunt-launch-video" },
        { label: "Feature announcement video", href: "/feature-announcement-video" },
      ],
    },
    {
      heading: "Legal",
      links: [
        { label: "Privacy Policy", href: "/privacy" },
        { label: "Terms of Service", href: "/terms" },
      ],
      cookieSettings: "Cookie Settings",
    },
    {
      heading: "Connect",
      links: [
        { label: "X", href: "https://x.com/introduceai" },
        { label: "LinkedIn", href: "https://www.linkedin.com/company/introduce" },
        { label: "Discord", href: "https://discord.gg/BpqvAjJnWu" },
      ],
    },
  ],
  copyrightYear: 2026,
};
