import { bot } from "./bot";
import { connectRedis } from "./db/redis";
import { logger } from "./utils/logger";

// Commands
import { registerStart } from "./commands/start";
import { registerHelp } from "./commands/help";
import { registerRole } from "./commands/role";
import { registerDetailRole } from "./commands/detailrole";
import { registerLang } from "./commands/lang";
import { registerRewrite } from "./commands/rewrite";
import { registerCustomRole } from "./commands/customrole";
import { registerSummary } from "./commands/summary";
import { registerDefault } from "./commands/default";

async function main() {
  await connectRedis();

  // Register all commands
  registerStart(bot);
  registerHelp(bot);
  registerRole(bot);
  registerDetailRole(bot);
  registerLang(bot);
  registerRewrite(bot);
  registerCustomRole(bot);
  registerSummary(bot);
  registerDefault(bot); // must be last (catch-all)

  bot.start({
    onStart(botInfo) {
      logger.info(`Bot started as @${botInfo.username}`);
    },
  });

  logger.info("Starting Tele-Role Bot...");
}

main().catch((err) => {
  logger.error("Fatal error during startup", err);
  process.exit(1);
});
