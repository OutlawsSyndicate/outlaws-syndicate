const API = "https://discord.com/api/v10";

async function request(path, authorization) {
  try {
    const res = await fetch(`${API}${path}`, {
      headers: { Authorization: authorization },
      cache: "no-store",
    });
    const body = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, code: body?.code, body };
  } catch (err) {
    return { ok: false, status: 0, code: err.message };
  }
}

/**
 * Busca al usuario en el servidor del Sindicato: primero con su propio permiso y,
 * si no se confirma, con el bot.
 *
 * Devuelve { member, reason }. Sin member, reason es:
 *   "not_member"  Discord confirma que la cuenta no está en el servidor
 *   "unavailable" no se ha podido comprobar (configuración, permisos o Discord caído)
 */
export async function findGuildMember({ accessToken, userId }) {
  const guildId  = process.env.DISCORD_GUILD_ID?.trim();
  const botToken = process.env.DISCORD_BOT_TOKEN?.trim();
  if (!guildId) {
    console.error("Discord membership: DISCORD_GUILD_ID is missing");
    return { member: null, reason: "unavailable" };
  }

  const own = await request(`/users/@me/guilds/${guildId}/member`, `Bearer ${accessToken}`);
  if (own.ok) return { member: own.body };

  const bot = botToken
    ? await request(`/guilds/${guildId}/members/${userId}`, `Bot ${botToken}`)
    : null;
  if (bot?.ok) return { member: bot.body };

  /* 10007 Unknown Member (bot) · 10004 Unknown Guild (usuario: no está en él) */
  const notMember = bot?.code === 10007 || (!bot && own.code === 10004);
  console.error(
    `Discord membership: user ${own.status}/${own.code}, bot ${bot ? `${bot.status}/${bot.code}` : "not configured"}`
  );
  return { member: null, reason: notMember ? "not_member" : "unavailable" };
}
