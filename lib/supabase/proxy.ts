import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/redirect";

/**
 * Server Componentはcookieを書き込めないため、Proxy（Next.js 16でのmiddleware改称）で
 * セッションの更新・未ログイン時のリダイレクトを行う（design.mdに明記はないが、
 * Supabase公式が必須としているパターン）。
 */
export async function updateSession(request: NextRequest) {
  // Route Handler（/api/cron/daily・/api/export/*）は各自の方法で認証を検証する
  // （CRON_SECRETヘッダー検証・Cookieセッション検証、design.md 5章）。
  // ここでリダイレクトすると、Cookieを持たないVercel Cronからのリクエストが
  // /auth/loginへ飛ばされてしまい、日次バッチが動かなくなる
  if (request.nextUrl.pathname.startsWith("/api")) {
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // createServerClientとgetClaims()の間にロジックを挟まない
  // （挟むとセッションが意図せず切れるバグの原因になりやすいため）
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims;

  const { pathname } = request.nextUrl;
  const isAuthPath = pathname.startsWith("/auth");
  const isAuthEntryPath =
    pathname === "/auth/login" || pathname === "/auth/signup";

  if (!user && !isAuthPath) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/login";
    url.search = "";
    // ログイン後に元の画面へ戻す（例: 家計簿リマインドの /expenses?date=...）
    const next = safeNextPath(`${pathname}${request.nextUrl.search}`);
    if (next !== "/") {
      url.searchParams.set("next", next);
    }
    return NextResponse.redirect(url);
  }

  if (user && isAuthEntryPath) {
    // ログイン済みで ?next= 付きのログイン画面を開いた場合も、戻り先へ送る
    // new URL(next, base) はnextの形によっては別ホストを解釈しうるため使わず、
    // 現在のURL（同じオリジン）のパスとクエリだけを差し替える
    const next = new URL(
      safeNextPath(request.nextUrl.searchParams.get("next")),
      "http://localhost",
    );
    const url = request.nextUrl.clone();
    url.pathname = next.pathname;
    url.search = next.search;
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
