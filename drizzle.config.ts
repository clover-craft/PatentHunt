For me because he works at the company that I'm using the tools that build it right and I'm like let me show something so I build this thing for him. That's about an hour and he is so floored he cannot believe it. I'm like look at you watch me do you know you know you're a developer like I'mimport { defineConfig } from "drizzle-kit";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL, ensure the database is provisioned");
}

export default defineConfig({
  out: "./migrations",
  schema: "./shared/schema.ts",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
});
