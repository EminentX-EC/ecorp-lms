import { z } from "zod";
// PostgreSQL UUIDs also include imported/hash-based identifiers without an RFC
// version/variant. Validate their shape; authorization remains in the database.
export const databaseId = z.guid();
