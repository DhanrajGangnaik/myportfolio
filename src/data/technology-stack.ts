import registry from "./technology-stack.json";

export type ExperienceStatus =
  "documented" | "confirmed" | "in-development" | "exploration";
export interface Technology {
  id: string;
  name: string;
  category: string;
  logo: string | null;
  alt: string;
  status: ExperienceStatus;
  evidence: string;
}
export const technologyCategories = registry.categories;
export const technologies = registry.technologies as Technology[];
export const experienceLabels: Record<ExperienceStatus, string> = {
  documented: "Documented work",
  confirmed: "Confirmed lab use",
  "in-development": "In development",
  exploration: "Exploration",
};
