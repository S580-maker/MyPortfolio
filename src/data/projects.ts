export interface Project {
  id: string;
  title: string;
  category: string;
  description: string;
  role?: string;
  technologies: string[];
  screenshots: { src: string; alt: string; width: number; height: number }[];
  liveUrl?: string;
  githubUrl?: string;
  status: string;
  problem?: string;
  approach?: string;
  contribution?: string;
}

// Keep project details grounded in supplied screenshots and live pages.
export const projects: Project[] = [
  {
    id: "src-sports-academy",
    title: "SRC Sports Academy",
    category: "Sports academy",
    description: "A university sports academy website for exploring disciplines, learning about training, and booking sessions.",
    technologies: [],
    screenshots: [{
      src: "/images/projects/src-sports-academy.png",
      alt: "Pentecost University SRC Sports Academy homepage",
      width: 1343,
      height: 629,
    }],
    liveUrl: "https://obodai-github-io.vercel.app/",
    status: "Live",
  },
  {
    id: "skill-flex",
    title: "Skill Flex",
    category: "Campus marketplace",
    description: "A campus marketplace where students can discover services, connect with providers, and offer their own skills.",
    technologies: [],
    screenshots: [{
      src: "/images/projects/skill-flex.png",
      alt: "Skill Flex student skills marketplace landing page",
      width: 1364,
      height: 631,
    }],
    liveUrl: "https://skillmate-six.vercel.app/landing.html",
    status: "Live",
  },
  {
    id: "morrow",
    title: "Morrow",
    category: "Learning workspace",
    description: "A learning workspace for planning courses, studying from course materials, collaborating with peers, and using an AI study coach.",
    technologies: [],
    screenshots: [{
      src: "/images/projects/morrow-learning-workspace.png",
      alt: "Morrow learning workspace sign-in page",
      width: 1362,
      height: 628,
    }],
    liveUrl: "https://logi-theta.vercel.app/",
    status: "Live",
  },
];
