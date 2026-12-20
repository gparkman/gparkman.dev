import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const posts = defineCollection({
  loader: glob({ base: "./src/content/posts", pattern: "**/*.{md,mdx}" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    publishedAt: z.coerce.date(),
    draft: z.boolean().default(false),
  }),
});

const projects = defineCollection({
  loader: glob({ base: "./src/content/projects", pattern: "**/*.{md,mdx}" }),
  schema: z
    .object({
      title: z.string().optional(),
      description: z.string().optional(),
      category: z.string(),
      repo: z
        .string()
        .regex(/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/)
        .optional(),
      demo: z.url().optional(),
      languages: z.array(z.string()).optional(),
      date: z.coerce.date().optional(),
      featured: z.boolean().default(false),
      draft: z.boolean().default(false),
    })
    .refine(
      (project) => project.repo || (project.title && project.description),
      {
        message: "give the project a repo, or both a title and a description.",
      },
    ),
});

export const collections = { posts, projects };
