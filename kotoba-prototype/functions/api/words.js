export async function onRequestGet({ env, request }) {
  if (!env.DB) return Response.json({ error: "Database is not configured" }, { status: 503 });
  const url = new URL(request.url);
  const initial = url.searchParams.get("initial");
  const query = initial
    ? env.DB.prepare("SELECT id, reading, written, meaning, explanation, level, group_name AS 'group', initial FROM words WHERE initial = ? ORDER BY reading").bind(initial)
    : env.DB.prepare("SELECT id, reading, written, meaning, explanation, level, group_name AS 'group', initial FROM words ORDER BY reading");
  const result = await query.all();
  return Response.json(result.results || [], {headers:{"Cache-Control":"public, max-age=60"}});
}
