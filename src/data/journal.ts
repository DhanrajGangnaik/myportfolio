import { allPosts } from "content-collections";

// Existing sample articles are retained on disk, but never published as personal work.
export const journalPosts = allPosts.filter(
  (post) => post.author !== "John Doe",
);
