import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import dotenv from "dotenv";

dotenv.config({ path: "../../.env" }); // Point to root .env

const sql = neon(process.env.DATABASE_URL as string);
const db = drizzle(sql);

export default db;
