import { bot } from "./bot";
import { connectRedis, addRecentMessage, getRecentMessages } from "./redis";
import { db } from "./db";
import { users, roles } from "./db/schema";
import { eq, isNull, or } from "drizzle-orm";
import { generateResponse } from "./ai";

// Ensure redis is connected
connectRedis();

// Helper to get user or create if not exists
async function getOrCreateUser(ctx: any) {
    const tgUser = ctx.from;
    if (!tgUser) return null;

    let user = await db.query.users.findFirst({
        where: eq(users.id, tgUser.id)
    });

    if (!user) {
        // Find default role ('kind person' generally has id=1 but name is more reliable)
        const defaultRole = await db.query.roles.findFirst({
            where: eq(roles.name, "kind person")
        });

        const newUsers = await db.insert(users).values({
            id: tgUser.id,
            first_name: tgUser.first_name,
            last_name: tgUser.last_name || null,
            username: tgUser.username || null,
            default_role_id: defaultRole?.id || null,
        }).returning();
        user = newUsers[0];
    }
    return user;
}

// Generate system prompt
async function getSystemPrompt(user: any, roleOverrides?: any) {
    let role = roleOverrides;
    if (!role && user.default_role_id) {
        role = await db.query.roles.findFirst({
            where: eq(roles.id, user.default_role_id)
        });
    }

    // Language priority: user's own language_code override > role's language_code > default 'ID'
    const language = user.language_code || role?.language_code || "ID";
    const roleDesc = role?.description || "You are a helpful assistant.";
    
    let prompt = `${roleDesc}\n\nPlease reply in ISO 639-1 language code "${language}" unless requested otherwise.`;
    if (user.memory) {
        prompt += `\n\nPersonal Notes about the User: ${user.memory}`;
    }
    return prompt;
}

// Helper to get user's active role and language info
async function getUserStatus(user: any) {
    const role = user.default_role_id
        ? await db.query.roles.findFirst({ where: eq(roles.id, user.default_role_id) })
        : null;
    const language = user.language_code || role?.language_code || "ID";
    return { role, language };
}

bot.command("start", async (ctx) => {
    const user = await getOrCreateUser(ctx);
    if (!user) return;

    const { role, language } = await getUserStatus(user);
    const globalRoles = await db.query.roles.findMany({ where: isNull(roles.owner_id) });
    const roleNames = globalRoles.map(r => r.name).join(", ");

    await ctx.reply(
        `🤖 *Welcome to Tele-Role Bot!*\n\n` +
        `📌 *Your current role:* ${role?.name ?? "none"}\n` +
        `🌐 *Your current language:* ${language} (ISO 639-1)\n\n` +
        `🎭 *Available global roles:* ${roleNames}\n\n` +
        `Type /help to see all commands.`,
        { parse_mode: "Markdown" }
    );
});

bot.command("help", async (ctx) => {
    const user = await getOrCreateUser(ctx);
    if (!user) return;

    const { role, language } = await getUserStatus(user);
    const globalRoles = await db.query.roles.findMany({ where: isNull(roles.owner_id) });
    const userRoles = await db.query.roles.findMany({ where: eq(roles.owner_id, user.id) });
    const allRoleNames = [
        ...globalRoles.map(r => `  • ${r.name} _(global)_`),
        ...userRoles.map(r => `  • ${r.name} _(yours)_`),
    ].join("\n");

    const helpText =
        `🤖 *Tele-Role Bot — Help*\n\n` +
        `📌 *Active role:* ${role?.name ?? "none"}\n` +
        `🌐 *Active language:* ${language} (ISO 639-1)\n\n` +
        `*🎭 Available Roles:*\n${allRoleNames}\n\n` +
        `*📋 Commands:*\n` +
        `/start — Welcome & status\n` +
        `/help — Show this message\n` +
        `/role {role\_name} — Switch your default role\n` +
        `/detailrole {role\_name} — View full details of a role\n` +
        `/lang {ISO639\-1} — Change your reply language \(e\.g\. EN, ID, JA, KO\)\n` +
        `/rewrite {text} — Rewrite text in your active role\'s style\n` +
        `/rewrite \-role={role\_name} {text} — Rewrite using a specific role\n` +
        `/customrole \-name={role\_name} {description} — Create a private role for yourself\n` +
        `/summary {text} — Summarize text in your active role\'s style\n\n` +
        `💬 *Chat mode:* Send any message without a command and the bot replies as your active role\.`;

    await ctx.reply(helpText, { parse_mode: "Markdown" });
});

bot.command("role", async (ctx) => {
    const user = await getOrCreateUser(ctx);
    if (!user) return;

    const roleName = ctx.match.trim();
    if (!roleName) {
        return ctx.reply("Please provide a role name: /role {role_name}");
    }

    const foundRole = await db.query.roles.findFirst({
        where: (r, { eq, and, sql }) => and(
            eq(sql`lower(${r.name})`, roleName.toLowerCase()),
            or(isNull(r.owner_id), eq(r.owner_id, user.id))
        )
    });

    if (!foundRole) {
        return ctx.reply("Role not found or you don't have access to it.");
    }

    await db.update(users).set({ default_role_id: foundRole.id }).where(eq(users.id, user.id));
    await ctx.reply(`✅ Default role changed to *${foundRole.name}*\n🌐 Language: ${foundRole.language_code}`, { parse_mode: "Markdown" });
});

bot.command("detailrole", async (ctx) => {
    const user = await getOrCreateUser(ctx);
    if (!user) return;

    const roleName = ctx.match.trim();
    if (!roleName) return ctx.reply("Usage: /detailrole {role_name}");

    const foundRole = await db.query.roles.findFirst({
        where: (r, { eq, and, sql }) => and(
            eq(sql`lower(${r.name})`, roleName.toLowerCase()),
            or(isNull(r.owner_id), eq(r.owner_id, user.id))
        )
    });

    if (!foundRole) return ctx.reply(`❌ Role '${roleName}' not found or you don't have access.`);

    const owner = foundRole.owner_id ? `_Private (yours)_` : `_Global_`;
    await ctx.reply(
        `🎭 *Role: ${foundRole.name}*\n` +
        `🌐 Language: ${foundRole.language_code}\n` +
        `🔒 Visibility: ${owner}\n\n` +
        `📝 *Description:*\n${foundRole.description}`,
        { parse_mode: "Markdown" }
    );
});

bot.command("lang", async (ctx) => {
    const user = await getOrCreateUser(ctx);
    if (!user) return;

    const langCode = ctx.match.trim().toUpperCase();
    if (!langCode) return ctx.reply("Usage: /lang {ISO 639-1 code}\nExample: /lang EN");

    // Basic ISO 639-1 validation (2 alpha characters)
    if (!/^[A-Z]{2}$/.test(langCode)) {
        return ctx.reply("❌ Invalid language code. Please use ISO 639-1 format (2 letters), e.g. EN, ID, JA, KO.");
    }

    await db.update(users).set({ language_code: langCode }).where(eq(users.id, user.id));
    await ctx.reply(`✅ Language updated to *${langCode}*\nAll future responses will be in this language.`, { parse_mode: "Markdown" });
});

bot.command("rewrite", async (ctx) => {
    const user = await getOrCreateUser(ctx);
    if (!user) return;

    let text = ctx.match.trim();
    let roleName = "";

    // Check for -role=
    const roleMatch = text.match(/^-role=([^\s]+)\s+(.*)/i);
    if (roleMatch) {
        roleName = roleMatch[1]!.replace(/['"]/g, '');
        text = roleMatch[2]!;
    } else {
        const strictMatch = text.match(/^-role\s+([^\s]+)\s+(.*)/i);
        if (strictMatch) {
            roleName = strictMatch[1]!;
            text = strictMatch[2]!;
        }
    }

    if (!text) return ctx.reply("Please provide text to rewrite.");

    let targetRole = null;
    if (roleName) {
        targetRole = await db.query.roles.findFirst({
            where: (r, { eq, and, sql }) => and(
                eq(sql`lower(${r.name})`, roleName.toLowerCase()),
                or(isNull(r.owner_id), eq(r.owner_id, user.id))
            )
        });
        if (!targetRole) {
            return ctx.reply(`Role '${roleName}' not found.`);
        }
    }

    const systemPrompt = await getSystemPrompt(user, targetRole);
    const instruction = `Please rewrite the following text according to your persona.\n\nText: ${text}`;
    
    // Show typing
    await ctx.replyWithChatAction("typing");
    const response = await generateResponse(instruction, systemPrompt);
    await ctx.reply(response);
});

bot.command("customrole", async (ctx) => {
    const user = await getOrCreateUser(ctx);
    if (!user) return;

    const pattern = ctx.match;
    const nameMatch = pattern.match(/^-name=([^\s]+)\s+(.*)/i) || pattern.match(/^-name\s+([^\s]+)\s+(.*)/i);

    if (!nameMatch) {
        return ctx.reply("Format: /customrole -name={role_name} {description}");
    }

    const newRoleName = nameMatch[1]!.replace(/['"]/g, '');
    const newDesc = nameMatch[2]!.trim();

    if (!newRoleName || !newDesc) {
        return ctx.reply("Please provide both a name and a description.");
    }

    await db.insert(roles).values({
        name: newRoleName,
        description: newDesc,
        language_code: "ID",
        owner_id: user.id
    }).onConflictDoNothing();

    await ctx.reply(`Custom role '${newRoleName}' created successfully! You can switch to it with /role ${newRoleName}`);
});

bot.command("summary", async (ctx) => {
    const user = await getOrCreateUser(ctx);
    if (!user) return;

    const text = ctx.match.trim();
    if (!text) return ctx.reply("Please provide text to summarize.");

    const systemPrompt = await getSystemPrompt(user);
    const instruction = `Summarize the following text in your own persona style.\n\nText: ${text}`;
    
    await ctx.replyWithChatAction("typing");
    const response = await generateResponse(instruction, systemPrompt);
    await ctx.reply(response);
});

// Conversation Fallback
bot.on("message:text", async (ctx) => {
    const user = await getOrCreateUser(ctx);
    if (!user) return;

    const text = ctx.message.text;
    const history = await getRecentMessages(user.id);
    const systemPrompt = await getSystemPrompt(user);

    await ctx.replyWithChatAction("typing");
    
    // Attempt to extract light memory from user inputs (simplistic approach: just saving "my name is/I like" roughly)
    const memoryRegex = /(my name is|i like|i hate|my favorite|i am|aku|saya|namaku) (.*)/i;
    if (memoryRegex.test(text)) {
        const memoryContent = (user.memory ? user.memory + "\n" : "") + text;
        await db.update(users).set({ memory: memoryContent }).where(eq(users.id, user.id));
    }

    const response = await generateResponse(text, systemPrompt, history);
    
    // Save to redis
    await addRecentMessage(user.id, "user", text);
    await addRecentMessage(user.id, "assistant", response);

    await ctx.reply(response);
});

// Start the bot
bot.start({
  onStart(botInfo) {
    console.log(`Bot initialized as @${botInfo.username}`);
  },
});

console.log("Starting Grammy Bot...");
