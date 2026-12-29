import type { Level } from "@/lib/levels";

export const skillGroups: {
  category: string;
  items: { name: string; level: Level }[];
}[] = [
  {
    category: "Backend",
    items: [
      { name: "Application architecture", level: "learning" },
      { name: "API development", level: "learning" },
      { name: "Database design", level: "learning" },
      { name: "Backend security", level: "learning" },
    ],
  },
  {
    category: "Currently exploring: Infrastructure, cloud & AI",
    items: [
      { name: "Linux", level: "exploring" },
      { name: "Networking", level: "exploring" },
      { name: "Cloud-native systems", level: "exploring" },
      { name: "Containers", level: "exploring" },
      { name: "Distributed systems", level: "exploring" },
      { name: "Platform engineering", level: "exploring" },
      { name: "Infrastructure automation", level: "exploring" },
      { name: "AI-native engineering", level: "exploring" },
      { name: "AI agents", level: "exploring" },
      { name: "Intelligent automation", level: "exploring" },
    ],
  },
];

export const capabilities: {
  number: string;
  title: string;
  body: string;
  level: Level;
}[] = [
  {
    number: "01",
    title: "Backend engineering",
    body: "Building APIs, application architecture, data modelling, and security-conscious workflows in live products.",
    level: "learning",
  },
  {
    number: "02",
    title: "Cloud and infrastructure",
    body: "Exploring Linux, networking, containers, deployment, and cloud-native systems.",
    level: "exploring",
  },
  {
    number: "03",
    title: "AI-native engineering",
    body: "Exploring agents, tool integration, and useful forms of intelligent automation.",
    level: "exploring",
  },
  {
    number: "04",
    title: "Systems engineering",
    body: "Connecting application behaviour with reliability, performance, and the infrastructure beneath it.",
    level: "exploring",
  },
];
