export interface Award {
  id: string;
  title: string;
  organization: string;
  date?: string;
  description: string;
  image?: { src: string; alt: string };
}

// Add only verifiable recognition and its source evidence.
export const awards: Award[] = [];
