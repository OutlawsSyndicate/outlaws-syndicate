import { requireMember } from "../../../../lib/session";
import { updateItem, deleteItem } from "../../../../lib/inventory-db";

export async function PUT(request, { params }) {
  const { session, denied } = await requireMember();
  if (denied) return denied;

  const id = parseInt(params.id, 10);
  const body = await request.json();

  const updated = await updateItem(id, session.user.id, {
    type:         body.type,
    name:         body.name,
    manufacturer: body.manufacturer,
    category:     body.category,
    imageUrl:     body.imageUrl,
    quantity:     body.quantity,
    quality:      body.quality,
    status:       body.status,
    assignedTo:   body.assignedTo,
    notes:        body.notes,
  });

  if (!updated) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  return Response.json({ item: updated });
}

export async function DELETE(request, { params }) {
  const { session, denied } = await requireMember();
  if (denied) return denied;

  const id = parseInt(params.id, 10);
  const ok = await deleteItem(id, session.user.id);

  if (!ok) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  return Response.json({ ok: true });
}
