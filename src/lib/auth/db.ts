import "server-only";
import { neon } from "@neondatabase/serverless";

let client: ReturnType<typeof neon<false, false>> | undefined;
/** CyberSight's own database. Tables are in db/schema.sql. */
export const db = () => (client ??= neon(process.env.DATABASE_URL!));
