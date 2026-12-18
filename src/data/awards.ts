import credly from "./credly-badges.json";

export type Category =
  | "award"
  | "recognition"
  | "certification"
  | "speaking"
  | "learning";

export interface Award {
  id: string;
  title: string;
  organization: string;
  year: string;
  description: string;
  image: string;
  fullImage?: string;
  link?: string;
  category: Category;
  featured?: boolean;
  issuedAt?: string;
  expiresAt?: string | null;
}

function badgeCategory(title: string): Category {
  if (title.includes("Challenge Winner")) return "award";
  if (/Speaker|Coach|Hackathon Leader|User Group/.test(title))
    return "speaking";
  if (/^Microsoft Certified|^AZ-/.test(title)) return "certification";
  if (
    /^OpenHack:|Essentials|Kusto Detective|Accessibility in Action/.test(title)
  )
    return "learning";
  return "recognition";
}

export const awards: Award[] = [
  {
    id: "skillgraph-2026",
    title:
      "Microsoft Global Hackathon 2026 - 1st Place Executive Challenge Winner",
    organization: "Microsoft",
    year: "2026",
    issuedAt: "2026-11-06",
    description:
      'First-place winner as a member of SkillGraph in the Executive Challenge: "Agentic Expert Networking: A Talent Acceleration Engine for All Employees." Certificate presented on November 6, 2026, and signed by Satya Nadella, Chairman and CEO.',
    image: "/img/awards/thumbnails/skillgraph_2026.webp",
    fullImage: "/img/awards/skillgraph_2026.webp",
    category: "award",
    featured: true,
  },
  {
    id: "mvp",
    title: "Microsoft Most Valuable Professional",
    organization: "Microsoft",
    year: "2017 - 2019",
    description:
      "Recognized as Microsoft MVP in Developer Technologies for technical community leadership, knowledge sharing, and contributions to the Microsoft developer ecosystem.",
    image: "/img/awards/thumbnails/mvp.webp",
    fullImage: "/img/awards/mvp.jpg",
    link: "https://www.credly.com/badges/704888fd-04ff-4678-9a19-7a322f8d7ef6",
    category: "award",
    featured: true,
  },
  {
    id: "gde",
    title: "Google Developer Expert",
    organization: "Google",
    year: "2015 - Present",
    description:
      "First Google Developer Expert from Sri Lanka in Web Technologies. Recognized for technical expertise, community contributions, and advocacy for Google technologies.",
    image: "/img/awards/thumbnails/gde.webp",
    fullImage: "/img/awards/gde.jpg",
    category: "award",
    featured: true,
  },
  {
    id: "noonies",
    title: "Most Outstanding Educator in Technology",
    organization: "HackerNoon Noonies",
    year: "2020",
    description:
      "Winner of the HackerNoon Noonies 2020 award for Most Outstanding Educator in Technology with 533 votes, recognized for empowering developers through mentoring, open source contributions, and community leadership.",
    image: "/img/awards/thumbnails/noonies_2020.webp",
    fullImage: "/img/awards/noonies_2020.jpg",
    link: "https://noonies.hackernoon.com/2020/technology/2020-most-outstanding-educator-in-technology",
    category: "award",
    featured: true,
  },
  {
    id: "stackoverflow",
    title: "Stack Overflow Top Contributor",
    organization: "Stack Overflow",
    year: "2012 - Present",
    description:
      "#1 Stack Overflow contributor from Sri Lanka with global Top 10 ranking in Azure, Angular, and Azure Cosmos DB tags. Helping developers worldwide solve complex technical challenges.",
    image: "/img/awards/thumbnails/stackoverflow.webp",
    fullImage: "/img/awards/stackoverflow.jpg",
    link: "https://stackoverflow.com/users/1749403/sajeetharan",
    category: "recognition",
  },
  {
    id: "99x",
    title: "99X Technology Leadership Award",
    organization: "99X Technology",
    year: "2018",
    description:
      "Recognized for outstanding technical leadership, innovation, and contributions to building high-quality software solutions for global clients.",
    image: "/img/awards/thumbnails/tech_leadership.webp",
    fullImage: "/img/awards/tech_leadership.jpg",
    category: "award",
  },
  ...credly.badges.map((badge) => ({
    ...badge,
    year: badge.issuedAt.slice(0, 4),
    category: badgeCategory(badge.title),
    featured: badge.id === "84adc74d-c638-42d9-9114-a80c3a9d8190",
  })),
];
