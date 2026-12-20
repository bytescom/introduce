import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { HERO } from "../data/content";

export default function AnnouncementStrip() {
  return (
    <div className="studio-badge">
      <span aria-hidden="true" className="hidden -space-x-2 min-[370px]:flex">
        {["rhode", "byredo", "allbirds"].map((poster) => (
          <Image
            key={poster}
            src={`/showcase/film/${poster}.webp`}
            width={26}
            height={26}
            alt=""
            className="size-6 rounded-full border border-surface object-cover sm:size-[26px]"
          />
        ))}
      </span>
      {HERO.badge}
      <a href="#showcase">
        Showcase <ArrowRight size={15} aria-hidden="true" />
      </a>
    </div>
  );
}
