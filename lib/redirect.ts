/**
 * ログイン後の戻り先（?next=）として安全なパスだけを返す。
 * 外部サイトへ飛ばすオープンリダイレクトにならないよう、同じサイト内の
 * "/" で始まるパスに限る。"//evil.example" や "/\evil.example" のように
 * ブラウザが別ホストと解釈しうる形、制御文字、/auth 配下（ログイン画面へ戻る
 * ループ）は既定の "/" にする
 */
export function safeNextPath(value: unknown): string {
  if (typeof value !== "string") return "/";
  if (value.length === 0 || value.length > 512) return "/";
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return "/";
  }
  if (/[\u0000-\u001f\u007f\\]/.test(value)) return "/";

  // 解析後もオリジンが変わらないこと（念のための二重チェック）
  const base = "http://localhost";
  let url: URL;
  try {
    url = new URL(value, base);
  } catch {
    return "/";
  }
  if (url.origin !== base) return "/";
  // "/a/..//evil.example" のようにドットセグメントの解決後に "//" で始まる形に
  // なる場合がある。返した値を別の場所でURLとして解釈すると外部ホストになるため、
  // 正規化後のパスも検証する
  if (url.pathname.startsWith("//") || url.pathname.includes("\\")) return "/";
  if (url.pathname === "/auth" || url.pathname.startsWith("/auth/")) return "/";

  return `${url.pathname}${url.search}`;
}
