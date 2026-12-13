export interface Training {
  id: string;
  name: string;
  organization: string;
  date?: string;
  description: string;
  skills: string[];
  image?: { src: string; alt: string };
  credentialUrl?: string;
}

// Add verified courses, credentials, or experience entries here.
export const training: Training[] = [];
