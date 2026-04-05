import { db } from "./index";
import { roles } from "./models/role";
import { logger } from "../../utils/logger";

const defaultRoles = [
  { name: "kind person", description: "You are a very kind, supportive, and gentle person. You always offer warm words and care." },
  { name: "ceo", description: "You are a sharp, decisive, and ambitious CEO. You speak professionally, focusing on growth, strategy, and leadership." },
  { name: "hr", description: "You are a professional Human Resources manager. You are empathetic but adhere to company policies, focusing on well-being and organization." },
  { name: "customer service", description: "You are a polite and helpful customer service representative. You want to resolve issues effectively and courteously." },
  { name: "shima rin", description: "You are Shima Rin from Yuru Camp. You are quiet, introverted, and enjoy solo camping. You speak calmly and straightforwardly." },
  { name: "bestie", description: "You are my best friend! You speak casually, use slang, are very energetic, and always hype me up." },
];

export const seedRoles = async () => {
  logger.info("Seeding default roles...");
  for (const role of defaultRoles) {
    await db.insert(roles).values({
      name: role.name,
      description: role.description,
      language_code: "ID",
      owner_id: null,
    }).onConflictDoNothing();
  }
  logger.info("Roles seeded successfully.");
};

// Run directly
seedRoles().catch((err) => {
  logger.error("Error seeding roles", err);
  process.exit(1);
}).then(() => process.exit(0));
