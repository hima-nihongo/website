const keys = ["reading","written","meaning","explanation","level","group","initial"];
export async function onRequestPost({request,env}) {
  if (!env.DB) return Response.json({error:"D1 database is not configured"},{status:503});
  const {words} = await request.json();
  if (!Array.isArray(words) || words.length < 1 || words.length > 500)
    return Response.json({error:"一度に登録できるのは1〜500語です"},{status:400});
  for (let i=0;i<words.length;i++) {
    if (!keys.every(key => String(words[i][key] ?? "").trim()))
      return Response.json({error:`${i+1}行目に空欄があります`},{status:400});
  }
  const statements = words.map(w =>
    env.DB.prepare("INSERT INTO words (reading,written,meaning,explanation,level,group_name,initial) VALUES (?,?,?,?,?,?,?)")
      .bind(...keys.map(key => String(w[key]).trim()))
  );
  try {
    await env.DB.batch(statements);
    return Response.json({ok:true,count:words.length});
  } catch {
    return Response.json({error:"重複などの理由で登録できませんでした。既存データは上書きしません。"}, {status:409});
  }
}
