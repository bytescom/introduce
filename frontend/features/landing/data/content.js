/**
 * Everything the landing page shows, in the order it appears on screen.
 */

export const HERO = {
  badge: "introduce AI Video Studio",
  headline: "Make videos with",
  brand: "introduce",
  subline:
    "Turn a website link into a product demo or a live-action ad. introduce uses your logo, colors, and copy to make a video that feels like your brand.",
};

export const STATS = [
  { label: "Teams", value: "4,523" },
  { label: "Projects", value: "4,874" },
  { label: "Video generated", value: "86,980", unit: "seconds" },
];

export const FOUNDER_LETTER = {
  eyebrow: "A letter from the founder",
  title: ["A letter to", "founders", "and marketing teams"],
  intro:
    "For the night before a launch, when the product is ready and the video isn't.",
  cite: "https://introduce.ai/about",
  paragraphs: [
    "I'm Joey, the founder of introduce. Before this I launched a few products of my own, and building them was never the hard part. The launch video was. The first one took me a week of keyframes, and it still didn't look like what I'd made.",
    "Most founders I know end up skipping it. The product is ready, launch is tomorrow, and the video is the first thing to go. Marketing teams hit the same wall from the other side: they need a new video every week, and nobody has a week to spend on each one.",
  ],
  pullquote:
    "introduce starts from what you already have. Paste your URL, or describe your product in one sentence. It reads your site, takes your real logo, colors, copy and screenshots, writes the script and the music, and hands back a finished video in about ten minutes. Narration is optional. If something feels off, say so in plain words and only that part changes. The hard work still happens. You just don't have to do it.",
  closing: [
    "Your first video is free to make and preview, no card needed, because you shouldn't have to pay to find out whether it looks right. I also read and answer every email myself, and most weeks, something a user asked for is what ships.",
    "If you're reading this the night before a launch, paste your URL and see what comes back. Your product took months to build. Its video shouldn't take another week.",
  ],
  author: { name: "Joey Zhu", role: "Founder / CEO, introduce", photo: "/joey.png" },
  seal: ["introduce", "Founder’s letter"],
};

export const BLOG = {
  eyebrow: "Blog",
  title:
    "Launch video guides, AI model tests and tool comparisons from introduce, and what we are building.",
  linkLabel: "Blog",
  href: "/blog",
  posts: [
    {
      title: "introduce MCP for ChatGPT and Claude, Plus Brand Kit",
      date: "2026-12-03",
      dateLabel: "Dec 3, 2026",
      href: "/blog/introduce-mcp-chatgpt-claude-brand-kit",
      cover: "/blog/mcp-brand-kit/cover-1600.jpg",
      excerpt:
        "introduce now works inside ChatGPT and Claude: ask for a video and it plays right in the chat. And Brand Kit keeps every brand you make videos for, with its logo, colors, fonts, pictures and house rules, in one place.",
    },
    {
      title:
        "Introducing introduce Film Mode: An AI Commercial Generator for TV, YouTube and X Ads",
      date: "2026-10-09",
      dateLabel: "Oct 9, 2026",
      href: "/blog/introducing-film-ai-commercial-generator",
      cover: "/blog/film/cover-1600.jpg",
      excerpt:
        "introduce Film mode turns a URL or a one-line idea into a live-action commercial with voiceover, sound and music. 5 to 45 seconds, 16:9 or 9:16, up to 4K. Free to preview.",
    },
    {
      title:
        "Claude Haiku 5.5 vs DeepSeek V4.1 Flash: 3× Cheaper and 2.6× Faster on a Real Agent Pipeline",
      date: "2026-10-08",
      dateLabel: "Oct 8, 2026",
      href: "/blog/claude-haiku-5-5-vs-deepseek-v4-1-flash",
      cover: "/blog/haiku-vs-deepseek/cover-1600.jpg",
      excerpt:
        "We replayed 8 real video projects through Claude Haiku 5.5 and DeepSeek V4.1 Flash on the same agent pipeline. Haiku 5.5 cost $0.046 per video against $0.142, finished in 4.6 minutes against 11.8, and wrote a third of the tokens.",
    },
  ],
};

export const CHANGELOG = {
  eyebrow: "Changelog",
  title:
    "Every introduce release with its date: AI models, Motion and Film, pricing and languages.",
  linkLabel: "All updates",
  href: "/changelog",
  entries: [
    {
      title: "Sign in with Microsoft",
      date: "2026-12-09",
      dateLabel: "Dec 9, 2026",
      href: "/changelog/2026-12-09-microsoft-sign-in",
      summary:
        "You can now sign up and sign in with a Microsoft account, alongside Google, GitHub and email.",
    },
    {
      title: "HappyWan joins Film mode",
      date: "2026-12-09",
      dateLabel: "Dec 9, 2026",
      href: "/changelog/2026-12-09-happywan",
      summary:
        "HappyWan, Alibaba's new all-in-one video model, is now in the Film model picker on every paid plan. HeyGen Video films with reference images cost less.",
    },
    {
      title: "Affiliate program: share introduce, earn 20%",
      date: "2026-12-07",
      dateLabel: "Dec 7, 2026",
      href: "/changelog/2026-12-07-affiliate-program",
      summary:
        "Share your link and earn 20% of what the people you refer pay in their first 12 months.",
    },
  ],
};

export const FAQ = {
  id: "home-faq-heading",
  title: "Common questions",
  items: [
    {
      question: "How do I turn a website URL into a product demo video?",
      answer:
        "Paste a public product URL into introduce. It reads the page, captures real UI screenshots, and writes an on-brand demo with a score made for it. Narration is optional. On the free plan you preview it in your browser, watermarked and up to 10 seconds long; a credit pack or a subscription unlocks export.",
      links: [
        { label: "Turn a website into a video", href: "/url-to-video" },
        { label: "Product demo video", href: "/product-demo-video" },
      ],
    },
    {
      question:
        "Does introduce use my real product interface, or stock footage?",
      answer:
        "Real interface. Screenshots are captured from the live page you paste and composed into scenes, so the video shows your actual UI rather than stock clips or a generated approximation.",
      links: [{ label: "Turn a website into a video", href: "/url-to-video" }],
    },
    {
      id: "pricing",
      question: "What does it cost if I only need one video?",
      answer:
        "The free plan includes 6 one-time credits, enough for one watermarked preview of up to 10 seconds in your browser. To export without a subscription, buy a credit pack: $15 gets 40 credits and unlocks 1080p and 4K export without a watermark. A subscription starts at $29 per month.",
      links: [{ label: "Pricing", href: "/pricing" }],
    },
    {
      id: "mcp",
      question: "Can I make videos from ChatGPT or Claude?",
      answer:
        "Yes. Connect introduce to ChatGPT, Claude, Claude Code, Codex or Cursor once, then ask for a video in the chat, with your own images if you like. It makes motion graphics videos and Film commercials in your own account, changes them, makes vertical versions, and exports and shares them at the same prices. It asks before it spends credits.",
      links: [{ label: "How to connect", href: "/mcp" }],
    },
  ],
};

export const EXPLAINER = {
  headingId: "home-sources-heading",
  title: "How each video is made",
  lead:
    "introduce is an AI video generator for brands. Paste a public website URL or describe the video in a sentence, and it makes an on-brand video one of two ways: a motion graphics video built from your site's logo, colors, copy and screenshots, with a score made for the cut, or, in Film mode, a live-action commercial of 5 to 45 seconds with believable people, voiceover, sound and music. You can also ask for one from ChatGPT, Claude or a coding agent once introduce is connected over MCP. By November 2026 it had made close to 3,000 videos for more than 2,700 people, from over 1,400 different websites.",
  bridge: "A motion graphics video is one code program, rendered frame by frame with",
  source: { label: "Remotion", href: "https://www.remotion.dev" },
  tail:
    "from real type and product imagery. A Film mode commercial is generated on video models, with voiceover and sound effects made in the same pass as the picture and music mixed underneath.",
  quote: "Create videos and motion graphics with React.",
};

export const COOKIE_NOTICE = {
  text: "We'd like to use analytics cookies to understand how visitors use our site. They're only set if you accept. Learn more in our",
  policyLabel: "Privacy Policy",
  policyHref: "/privacy",
};
