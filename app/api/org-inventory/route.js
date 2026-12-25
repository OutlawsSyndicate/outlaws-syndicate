import { requireMember } from "../../../lib/session";
import { getAllInventory, mapAllToFrontend } from "../../../lib/inventory-db";

export async function GET() {
  const { denied } = await requireMember();
  if (denied) return denied;

  const items = await getAllInventory();
  return Response.json({ items: mapAllToFrontend(items) });
}
