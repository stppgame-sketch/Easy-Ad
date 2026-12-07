// 매일 크론(wrangler.jsonc triggers): 만료 후 30일 지난 광고 삭제 → 사진 파일 삭제 → 포인트 만료 정리
// 필요한 Secret(Cloudflare 대시보드에서만 입력, 코드·GitHub·채팅 금지): SUPABASE_URL, SUPABASE_SERVICE_KEY
export default {
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(run(env));
  },
  // 정적 파일은 assets 가 먼저 처리합니다. 남는 요청은 그대로 assets 로 넘깁니다.
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
};

async function run(env) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_KEY) {
    console.log('purge: SUPABASE_URL / SUPABASE_SERVICE_KEY 가 없어 건너뜀');
    return;
  }
  const base = env.SUPABASE_URL.replace(/\/$/, '');
  // 새 방식 키(sb_secret_...)는 apikey 로만, 예전 service_role 키(JWT)는 apikey + Authorization 으로 보냅니다.
  const headers = { apikey: env.SUPABASE_SERVICE_KEY, 'Content-Type': 'application/json' };
  if (!env.SUPABASE_SERVICE_KEY.startsWith('sb_')) {
    headers.Authorization = `Bearer ${env.SUPABASE_SERVICE_KEY}`;
  }
  const rpc = async (name, body = {}) => {
    const r = await fetch(`${base}/rest/v1/rpc/${name}`, { method: 'POST', headers, body: JSON.stringify(body) });
    if (!r.ok) throw new Error(`${name} ${r.status}`);
    return r.json();
  };

  try {
    // 1) 광고 삭제 (500건씩, 최대 10회) — 사진 경로는 purge_queue 에 쌓임
    for (let i = 0; i < 10; i += 1) {
      const n = await rpc('purge_expired_ads', { p_limit: 500 });
      if (!n) break;
    }
    // 2) 큐의 사진 파일을 Storage 에서 삭제한 뒤 큐 행 제거
    for (let i = 0; i < 50; i += 1) {
      const r = await fetch(`${base}/rest/v1/purge_queue?select=id,bucket,path&order=id&limit=200`, { headers });
      const rows = await r.json();
      if (!Array.isArray(rows) || rows.length === 0) break;
      const byBucket = {};
      for (const row of rows) (byBucket[row.bucket] ||= []).push(row);
      for (const [bucket, items] of Object.entries(byBucket)) {
        const del = await fetch(`${base}/storage/v1/object/${bucket}`, {
          method: 'DELETE',
          headers,
          body: JSON.stringify({ prefixes: items.map((x) => x.path) }),
        });
        if (!del.ok) throw new Error(`storage ${del.status}`);
        await fetch(`${base}/rest/v1/purge_queue?id=in.(${items.map((x) => x.id).join(',')})`, {
          method: 'DELETE',
          headers,
        });
      }
    }
  } catch (e) {
    console.log('purge 실패:', String(e));
  }
  try {
    await rpc('run_point_maintenance'); // 포인트 만료 정리·알림·추천 점검 (SQL 0012)
  } catch (e) {
    console.log('point maintenance 실패:', String(e));
  }
}
