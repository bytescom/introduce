/**
 * Showcase pool. The page shows eight of these per load: two tall motion
 * graphics cards, two tall Film cards, and four landscape cards.
 */

/* Videos stream from the same public bucket the reference page uses. */
export const SHOWCASE_MEDIA_BASE = "https://storage.motionflare.ai/assets/showcase";

export const RATIO = {
  motionTall: 0.5625,
  motionWide: 1.7777777777777777,
  filmTall: 0.5714285714285714,
  filmTallAlt: 0.571875,
  filmWide: 1.7486338797814207,
};

const motion = (name, domain, duration, seconds, description, file, slug, ratio = RATIO.motionTall) => ({
  name,
  domain,
  duration,
  seconds,
  description,
  kind: "motion",
  file,
  slug,
  ratio,
});

const film = (name, domain, duration, seconds, description, file, ratio = RATIO.filmTall) => ({
  name,
  domain,
  duration,
  seconds,
  description,
  kind: "film",
  slug: null,
  file,
  ratio,
});

export const showcaseItems = [
  // Motion graphics, portrait
  motion("Cal.com", "cal.com", "0:15", 15, "Scheduling that books the meeting without the back-and-forth", "cal", "scheduling-app-launch-video"),
  motion("Clerk", "clerk.com", "0:15", 15, "Sign-in and user management, embedded in minutes", "clerk", "authentication-platform-launch-video"),
  motion("Expo", "expo.dev", "0:15", 15, "Build, ship and update React Native apps from one toolchain", "expo", "mobile-app-platform-launch-video"),
  motion("Granola", "granola.ai", "0:15", 15, "AI meeting notes that turn into follow-ups on their own", "granola", "ai-meeting-notes-launch-video"),
  motion("Lovable", "lovable.dev", "0:15", 15, "Describe an app in a sentence and watch it come to life", "lovable", "ai-app-builder-launch-video"),
  motion("Midjourney", "midjourney.com", "0:15", 15, "Turn a single prompt into striking images, now in native 2K", "midjourney", "ai-image-generator-launch-video"),
  motion("Resend", "resend.com", "0:15", 15, "Email for developers, sent with a few lines of code", "resend", "email-api-launch-video"),
  motion("Runway", "runway.com", "0:15", 15, "AI that generates video and simulates the real world", "runway", "ai-video-model-launch-video"),
  motion("Suno", "suno.com", "0:15", 15, "Turn one idea into a full, studio-quality song", "suno", "ai-music-generator-launch-video"),
  motion("Wispr Flow", "wisprflow.ai", "0:15", 15, "Voice dictation that writes four times faster than typing", "wisprflow", "voice-dictation-app-launch-video"),

  // Motion graphics, landscape
  motion("Cursor", "cursor.com", "0:30", 30, "The coding agent, from one prompt to a landing page", "cursor", "ai-code-editor-launch-video", RATIO.motionWide),
  motion("ElevenLabs", "elevenlabs.io", "0:30", 30, "Voice, video and localization in one AI platform", "elevenlabs", "ai-voice-platform-launch-video", RATIO.motionWide),
  motion("Framer", "framer.com", "0:30", 30, "Design sites with an agent, right on the canvas", "framer", "website-builder-launch-video", RATIO.motionWide),
  motion("Linear", "linear.app", "0:30", 30, "Plan and build product in one focused issue tracker", "linear", "project-management-tool-launch-video", RATIO.motionWide),
  motion("Motionflare", "motionflare.ai", "0:30", 30, "Paste a link, get an on-brand video in minutes", "motionflare", "saas-launch-video", RATIO.motionWide),
  motion("Notion", "notion.com", "0:30", 30, "Docs, projects and knowledge in one connected workspace", "notion", "team-workspace-launch-video", RATIO.motionWide),
  motion("Perplexity", "perplexity.ai", "0:30", 30, "Ask anything, get answers with sources", "perplexity", "ai-search-engine-launch-video", RATIO.motionWide),
  motion("Raycast", "raycast.com", "0:30", 30, "Your shortcut to everything, from apps to AI", "raycast", "mac-productivity-app-launch-video", RATIO.motionWide),
  motion("Stripe", "stripe.com", "0:30", 30, "Payments and billing, from your first transaction to your billionth", "stripe-new", "payments-platform-launch-video", RATIO.motionWide),
  motion("Supabase", "supabase.com", "0:30", 30, "The Postgres backend: database, auth and storage in one", "supabase", "database-platform-launch-video", RATIO.motionWide),
  motion("Vercel", "vercel.com", "0:30", 30, "Coding agents deploy on their own via API, CLI and MCP", "vercel", "developer-platform-launch-video", RATIO.motionWide),

  // Film, portrait
  film("Aesop", "aesop.com", "0:20", 20, "A fragrance hidden between old books on a shelf", "aesop"),
  film("Allbirds", "allbirds.com", "0:10", 10, "Light knit sneakers on an easy morning walk", "allbirds"),
  film("Away", "awaytravel.com", "0:26", 26, "Packing day on a home video, before the trip begins", "awaytravel"),
  film("Byredo", "byredo.com", "0:15", 15, "A fragrance discovery set, opened vial by vial", "byredo", RATIO.filmTallAlt),
  film("Calendly", "calendly.com", "0:31", 31, "A 1970s office day, and a diary that finally keeps up", "calendly"),
  film("Duolingo", "duolingo.com", "0:26", 26, "From tape-reel drills to learning a language by playing", "duolingo"),
  film("Glossier", "glossier.com", "0:15", 15, "Morning skincare in soft bathroom light", "glossier"),
  film("Jacquemus", "jacquemus.com", "0:15", 15, "Leather boat shoes on a sunlit harbor quay", "jacquemus", RATIO.filmTallAlt),
  film("Oatly", "oatly.com", "0:15", 15, "A passport stamp, then a slow pour of oat milk", "oatly"),
  film("Parachute", "parachutehome.com", "0:15", 15, "Quilted bedding in slow morning light", "parachute"),
  film("Rare Beauty", "rarebeauty.com", "0:15", 15, "Liquid blush, tapped on with a fingertip", "rarebeauty"),
  film("Rhode", "rhodeskin.com", "0:15", 15, "Strawberry-red patches, peeled off and pressed on", "rhode"),
  film("Toteme", "toteme-studio.com", "0:15", 15, "A teddy coat among stone columns, Fall/Winter 2026", "toteme", RATIO.filmTallAlt),
  film("Warby Parker", "warbyparker.com", "0:15", 15, "Tortoiseshell frames on a cobalt blue set", "warbyparker"),

  // Film, landscape
  film("Arket", "arket.com", "0:15", 15, "Wool knitwear on a rail in low winter sun", "arket", RATIO.filmWide),
  film("HAY", "hay.com", "0:15", 15, "A tulip painted on a plate, then set in a sunlit room", "hay", RATIO.filmWide),
  film("Heath Ceramics", "heathceramics.com", "0:15", 15, "Handmade plates, from the studio shelf to the dinner table", "heathceramics", RATIO.filmWide),
  film("Le Creuset", "lecreuset.com", "0:15", 15, "A stew simmering slowly in a cast-iron pot", "lecreuset", RATIO.filmWide),
  film("Liquid Death", "liquiddeath.com", "0:15", 15, "One cold can on concrete, made to murder your thirst", "liquiddeath", 1.75),
  film("Patagonia", "patagonia.com", "0:10", 10, "Two climbers share a hot drink on a granite ledge at dawn", "patagonia", RATIO.motionWide),
  film("Sonos", "sonos.com", "0:15", 15, "A home speaker beside the morning coffee", "sonos", RATIO.filmWide),
];

export const posterPath = (item) => `/showcase/${item.kind}/${item.file}.webp`;

export const videoSrc = (item) => `${SHOWCASE_MEDIA_BASE}/${item.kind}/${item.file}.mp4`;

const isTall = (item) => item.ratio < 1;

/**
 * Draws the eight cards for one grid in slot order:
 * tall, tall, wide, wide | tall, tall, wide, wide.
 */
export function pickShowcase(random = Math.random) {
  const tallMotion = showcaseItems.filter((i) => i.kind === "motion" && isTall(i));
  const tallFilm = showcaseItems.filter((i) => i.kind === "film" && isTall(i));
  const wide = showcaseItems.filter((i) => !isTall(i));

  const draw = (pool) => pool.splice(Math.floor(random() * pool.length), 1)[0];

  return [
    draw(tallMotion),
    draw(tallFilm),
    draw(wide),
    draw(wide),
    draw(tallMotion),
    draw(tallFilm),
    draw(wide),
    draw(wide),
  ];
}
