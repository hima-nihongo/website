const columns = ["reading","written","meaning","explanation","level","group","initial"];
const fail = (message,status=400) => Response.json({error:message},{status});
const clean = value => Object.fromEntries(columns.map(key => [key,String(value[key] ?? "").trim()]));
const valid = value => columns.every(key => value[key]);
export async function onRequestGet({env}) {
  if (!env.DB) return fail("D1 database is not configured",503);
  const result = await env.DB.prepare("SELECT id,reading,written,meaning,explanation,level,group_name AS 'group',initial FROM words ORDER BY initial,reading").all();
  return Response.json(result.results || []);
}
export async function onRequestPost({request,env}) {
  if (!env.DB) return fail("D1 database is not configured",503);
  const word = clean(await request.json());
  if (!valid(word)) return fail("必須項目に空欄があります");
  try {
    await env.DB.prepare("INSERT INTO words (reading,written,meaning,explanation,level,group_name,initial) VALUES (?,?,?,?,?,?,?)")
      .bind(word.reading,word.written,word.meaning,word.explanation,word.level,word.group,word.initial).run();
    return Response.json({ok:true});
  } catch { return fail("登録できません。同じ読み方・表記の単語がある可能性があります。",409); }
}
export async function onRequestPut({request,env}) {
  if (!env.DB) return fail("D1 database is not configured",503);
  const body = await request.json(), word = clean(body);
  if (!body.id || !valid(word)) return fail("IDまたは必須項目が不足しています");
  try {
    await env.DB.prepare("UPDATE words SET reading=?,written=?,meaning=?,explanation=?,level=?,group_name=?,initial=?,updated_at=CURRENT_TIMESTAMP WHERE id=?")
      .bind(word.reading,word.written,word.meaning,word.explanation,word.level,word.group,word.initial,body.id).run();
    return Response.json({ok:true});
  } catch { return fail("更新できませんでした。重複などを確認してください。",409); }
}
export async function onRequestDelete({request,env}) {
  if (!env.DB) return fail("D1 database is not configured",503);
  const {id} = await request.json();
  if (!id) return fail("IDがありません");
  await env.DB.prepare("DELETE FROM words WHERE id=?").bind(id).run();
  return Response.json({ok:true});
}
