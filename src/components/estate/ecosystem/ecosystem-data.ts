import { technologies, technologyCategories } from "@/data/technology-stack";
export const domains = technologyCategories.map((domain) => ({
  ...domain,
  label: domain.name.toUpperCase(),
  technologies: technologies.filter(
    (technology) => technology.category === domain.id,
  ),
}));
export type Domain = (typeof domains)[number];
