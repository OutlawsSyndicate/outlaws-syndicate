import NextAuth from "next-auth";
import DiscordProvider from "next-auth/providers/discord";
import { findGuildMember } from "../../../../lib/discord-member";

/* ── Rank priority (highest first) ── */
const RANK_MAP = [
  { env: "DISCORD_ROLE_COMANDANTE", name: "COMANDANTE", icon: "👑", color: "#f472b6" },
  { env: "DISCORD_ROLE_GENERAL",    name: "GENERAL",    icon: "⚔️",  color: "#f97316" },
  { env: "DISCORD_ROLE_CAPITAN",    name: "CAPITAN",    icon: "💧", color: "#34d399" },
  { env: "DISCORD_ROLE_TENIENTE",   name: "TENIENTE",   icon: "🔑", color: "#60a5fa" },
  { env: "DISCORD_ROLE_SOLDADO",    name: "SOLDADO",    icon: "💀", color: "#a78bfa" },
  { env: "DISCORD_ROLE_RECLUTA",    name: "RECLUTA",    icon: "🔧", color: "#4ade80" },
  { env: "DISCORD_ROLE_ALIADO",     name: "ALIADO",     icon: "👤", color: "#94a3b8" },
];

const NOVATO_RANK = { name: "NOVATO", icon: "🎯", color: "#94a3b8" };

/* La pertenencia se comprueba al entrar; pasado este tiempo hay que volver a hacerlo */
const MEMBERSHIP_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

function resolveRank(memberRoles = []) {
  for (const r of RANK_MAP) {
    const roleId = process.env[r.env];
    if (roleId && memberRoles.includes(roleId)) {
      return { name: r.name, icon: r.icon, color: r.color };
    }
  }
  return NOVATO_RANK;
}

export const authOptions = {
  providers: [
    DiscordProvider({
      clientId:     process.env.DISCORD_CLIENT_ID,
      clientSecret: process.env.DISCORD_CLIENT_SECRET,
      /* Discord añade este valor (iss) a su respuesta; sin declararlo, se rechaza el inicio de sesión */
      issuer:       "https://discord.com",
      authorization: {
        params: {
          scope: "identify email guilds.members.read",
        },
      },
    }),
  ],
  callbacks: {
    async jwt({ token, account, profile }) {
      /* Only on first sign-in */
      if (account?.access_token) {
        const { member, reason } = await findGuildMember({
          accessToken: account.access_token,
          userId:      account.providerAccountId,
        });
        token.callsign = member?.nick || profile?.global_name || token.name;
        token.avatar   = member?.avatar
          ? `https://cdn.discordapp.com/guilds/${process.env.DISCORD_GUILD_ID}/users/${token.sub}/avatars/${member.avatar}.png`
          : token.picture;
        token.rank = resolveRank(member?.roles ?? []);
        token.inGuild = !!member;
        token.guildReason = reason;
        token.guildCheckedAt = Date.now();
      }
      return token;
    },
    async session({ session, token }) {
      session.user.id       = token.sub;
      session.user.callsign = token.callsign ?? session.user.name;
      session.user.avatar   = token.avatar   ?? session.user.image;
      session.user.rank     = token.rank     ?? NOVATO_RANK;
      const fresh = Date.now() - (token.guildCheckedAt ?? 0) < MEMBERSHIP_MAX_AGE;
      session.user.inGuild      = token.inGuild === true && fresh;
      session.user.guildExpired = !fresh;
      session.user.guildReason  = token.guildReason ?? null;
      return session;
    },
  },
  pages: {
    signIn: "/",
  },
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };
