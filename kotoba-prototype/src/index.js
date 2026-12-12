
const BASE_PATH = "/kotoba-prototype";

const json = (data, status = 200, headers = {}) =>
  Response.json(data, { status, headers });

const columns = ["reading", "written", "meaning", "explanation", "level", "group", "initial"];
const cleanWord = value => Object.fromEntries(columns.map(key => [key, String(value?.[key] ?? "").trim()]));
const validWord = value => columns.every(key => value[key]);

async function handleApi(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;

  if (path === "/api/words" && request.method === "GET") {
    if (!env.DB) return json({ error: "Database is not configured" }, 503);

    const initial = url.searchParams.get("initial");
    const query = initial
      ? env.DB.prepare("SELECT id, reading, written, meaning, explanation, level, group_name AS 'group', initial FROM words WHERE initial = ? ORDER BY reading").bind(initial)
      : env.DB.prepare("SELECT id, reading, written, meaning, explanation, level, group_name AS 'group', initial FROM words ORDER BY reading");

    const result = await query.all();
    return json(result.results || [], 200, { "Cache-Control": "public, max-age=60" });
  }

  if (path.startsWith("/api/admin/")) {
    if (!request.headers.get("cf-access-authenticated-user-email")) {
      return json({ error: "管理者としてログインしてください。" }, 403);
    }
    if (!env.DB) return json({ error: "D1 database is not configured" }, 503);

    if (path === "/api/admin/words" && request.method === "GET") {
      const result = await env.DB.prepare(
        "SELECT id,reading,written,meaning,explanation,level,group_name AS 'group',initial FROM words ORDER BY initial,reading"
      ).all();
      return json(result.results || []);
    }

    if (path === "/api/admin/words" && request.method === "POST") {
      const word = cleanWord(await request.json());
      if (!validWord(word)) return json({ error: "必須項目に空欄があります" }, 400);
      try {
        await env.DB.prepare(
          "INSERT INTO words (reading,written,meaning,explanation,level,group_name,initial) VALUES (?,?,?,?,?,?,?)"
        ).bind(word.reading, word.written, word.meaning, word.explanation, word.level, word.group, word.initial).run();
        return json({ ok: true });
      } catch {
        return json({ error: "登録できません。同じ読み方・表記の単語がある可能性があります。" }, 409);
      }
    }

    if (path === "/api/admin/words" && request.method === "PUT") {
      const body = await request.json();
      const word = cleanWord(body);
      if (!body.id || !validWord(word)) return json({ error: "IDまたは必須項目が不足しています" }, 400);
      try {
        await env.DB.prepare(
          "UPDATE words SET reading=?,written=?,meaning=?,explanation=?,level=?,group_name=?,initial=?,updated_at=CURRENT_TIMESTAMP WHERE id=?"
        ).bind(word.reading, word.written, word.meaning, word.explanation, word.level, word.group, word.initial, body.id).run();
        return json({ ok: true });
      } catch {
        return json({ error: "更新できませんでした。重複などを確認してください。" }, 409);
      }
    }

    if (path === "/api/admin/words" && request.method === "DELETE") {
      const { id } = await request.json();
      if (!id) return json({ error: "IDがありません" }, 400);
      await env.DB.prepare("DELETE FROM words WHERE id=?").bind(id).run();
      return json({ ok: true });
    }

    if (path === "/api/admin/words/import" && request.method === "POST") {
      const { words } = await request.json();
      if (!Array.isArray(words) || words.length < 1 || words.length > 500)
        return json({ error: "一度に登録できるのは1〜500語です" }, 400);

      const cleaned = words.map(cleanWord);
      for (let i = 0; i < cleaned.length; i++) {
        if (!validWord(cleaned[i])) return json({ error: `${i + 1}行目に空欄があります` }, 400);
      }

      const statements = cleaned.map(w =>
        env.DB.prepare(
          "INSERT INTO words (reading,written,meaning,explanation,level,group_name,initial) VALUES (?,?,?,?,?,?,?)"
        ).bind(w.reading, w.written, w.meaning, w.explanation, w.level, w.group, w.initial)
      );

      try {
        await env.DB.batch(statements);
        return json({ ok: true, count: cleaned.length });
      } catch {
        return json({ error: "重複などの理由で登録できませんでした。既存データは上書きしません。" }, 409);
      }
    }
  }

  return json({ error: "Not found" }, 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const pathname = url.pathname;

    if (pathname !== BASE_PATH && !pathname.startsWith(BASE_PATH + "/")) {
      return env.ASSETS.fetch(request);
    }

    const normalizedPath = pathname.slice(BASE_PATH.length) || "/";
    const normalizedUrl = new URL(url);
    normalizedUrl.pathname = normalizedPath;

    const normalizedRequest = new Request(normalizedUrl.toString(), request);

    if (normalizedPath.startsWith("/api/")) {
      return handleApi(normalizedRequest, env);
    }

    if (normalizedPath === "/admin.html" || normalizedPath.startsWith("/admin/")) {
      if (!request.headers.get("cf-access-authenticated-user-email")) {
        return new Response("管理者ログインが必要です。Cloudflare Accessを設定してください。", {
          status: 403,
          headers: { "Content-Type": "text/plain; charset=utf-8" }
        });
      }
    }

    return env.ASSETS.fetch(normalizedRequest);
  }
};
