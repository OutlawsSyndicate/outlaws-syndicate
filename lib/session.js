import { getServerSession } from "next-auth";
import { authOptions } from "../app/api/auth/[...nextauth]/route";

/**
 * Sesión de un miembro del servidor de Discord.
 * Todo endpoint privado debe empezar por aquí: la base de datos se consulta con
 * la clave de servicio, que se salta sus permisos.
 *
 *   const { session, denied } = await requireMember();
 *   if (denied) return denied;
 */
export async function requireMember() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return { denied: Response.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  if (session.user.inGuild !== true) {
    return { denied: Response.json({ error: "Members only" }, { status: 403 }) };
  }
  return { session };
}
