import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as userModel from "./models/user";
import * as roleModel from "./models/role";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is not set in the environment variables");
}

const client = postgres(connectionString);
export const db = drizzle(client, { schema: { ...userModel, ...roleModel } });
