/**
 * ネットプリント企画（季節限定・記念日などのプレゼント企画）の設定
 *
 * 特設ページ /gift/<id> と、トップページのバナーはこのファイルだけを見て生成される。
 * 新しい企画を追加するときは:
 *   1. 画像を用意する（node tools/make-netprint-assets.mjs … で
 *      public/assets/netprint/<id>/ にバナー・サンプルを書き出す）
 *   2. 下の `netprintCampaigns` 配列に1件追加する
 * だけでよい（ページやコンポーネントの編集は不要）。
 *
 * ■ 公開制御
 *   status: "draft"     … ページもバナーもビルドされない（本番では 404）。
 *                          `astro dev` では確認用に表示される
 *   status: "published" … ページがビルドされ、startAt〜endAt の間だけ配布が有効になる
 *
 * ■ 公開期間（日本標準時で書く。末尾の +09:00 を必ず付ける）
 *   startAt より前 … トップのバナー非表示／特設ページは「公開予定」のみ表示
 *   期間中         … バナー表示／全機能有効
 *   endAt より後   … バナー非表示／ボタン無効・配布終了メッセージ（ページはアーカイブとして残る）
 *   切り替えは閲覧者のブラウザの時計で自動的に行われる（再デプロイ不要）。
 *
 *   ※ このサイトは静的サイトで、リポジトリも公開されている。期間前の非表示は
 *     「画面に出さない」だけで、配布URLや画像はソース上に存在する。
 *     公開前に絶対に見せたくない場合は、公開したい時刻まで push しない
 *     （または status を "draft" のままにしておく）こと。
 *
 * ■ 予約番号・QRコードについて
 *   レップリの予約番号とQRコードは数日ごとに更新されるため、サイトには載せない。
 *   各ボタンは対応するレップリの配布ページ（url）へ案内する。
 *
 * ■ フチあり・フチなしについて
 *   レップリへの登録はフチの有無に関係しない（実機で確認済み）。
 *   ファミリーマート・ローソン・ミニストップはマルチコピー機の画面で選べ、
 *   セブンイレブンは常にフチなしで印刷される。そのため配布URLはイラスト1種につき1本。
 */

export type NetprintStatus = "draft" | "published";

export interface NetprintImage {
  /** /public 配下のパス（掲載用に縮小したサンプル。配布用の原寸は置かない） */
  src: string;
  /** スマートフォン向けの小さい版（任意） */
  srcSmall?: string;
  width: number;
  height: number;
  alt: string;
}

export interface NetprintIllustration {
  /** イラストID（英小文字・数字・ハイフン） */
  id: string;
  /** イラスト名称 */
  name: string;
  /** 名称の補足（任意） */
  note?: string;
  /** サンプル画像 */
  sample: NetprintImage;
  /** 配布URL（レップリ）。フチあり・フチなしは印刷時にコンビニ側で決まる */
  url: string;
  /** 表示順序（小さい順） */
  order: number;
}

export interface NetprintCampaign {
  /** 企画ID。特設ページのURL /gift/<id> になる */
  id: string;
  /** 企画名（管理用・バナーの代替テキストなどに使用） */
  name: string;
  /** 公開状態 */
  status: NetprintStatus;
  /** ページタイトル（英字） */
  titleEn: string;
  /** ページタイトル（日本語） */
  titleJa: string;
  /** 公開開始日時（JST, ISO 8601） */
  startAt: string;
  /** 公開終了日時（JST, ISO 8601）。この時刻を過ぎると配布終了 */
  endAt: string;
  /**
   * 開始時期の表示文言（任意）。未設定なら startAt を日時で表示する。
   * 例: "クリスマス配信の終了後"
   */
  startLabel?: string;
  /** トップページ用バナー画像（3:1 推奨・1800×600）。未設定ならバナーは出ない */
  banner?: NetprintImage;
  /** OGP画像パス（1200×630 推奨）。未設定ならサイト共通のOGP画像 */
  ogImage?: string;
  /** OGPタイトル */
  ogTitle: string;
  /** OGP説明文（meta description にも使用） */
  ogDescription: string;
  /** メッセージ（1要素＝1段落） */
  message: string[];
  /** メッセージの署名 */
  signature?: string;
  /** イラスト一覧 */
  illustrations: NetprintIllustration[];
  /** 注意事項（未設定なら DEFAULT_NOTES） */
  notes?: string[];
  /** ページの装飾テーマ（未設定なら標準）。"christmas" は雪と赤・緑の差し色が入る */
  theme?: "christmas";
}

/* ------------------------------------------------------------------
   共通情報（レップリ / コンビニ）
------------------------------------------------------------------ */

/** 対応コンビニ（レップリの配布ページの区分に合わせて2グループ） */
export const NETPRINT_STORES = [
  { key: "seven", names: ["セブンイレブン"], note: "フチなし印刷のみ" },
  {
    key: "nwps",
    names: ["ファミリーマート", "ローソン", "ミニストップ"],
    note: "フチあり・フチなしをコピー機で選べます",
  },
] as const;

/** 用紙・料金の公式案内（レップリ公式「つかいかた」からリンクされている各社ページ） */
export const NETPRINT_OFFICIAL_LINKS = [
  { label: "レップリ つかいかた", url: "https://letspri.com/how_to_use.html" },
  {
    label: "用紙と料金（ファミリーマート・ローソン・ミニストップ）",
    url: "https://smj.jp.sharp/bs/networkprint/household.html",
  },
  {
    label: "用紙と料金（セブンイレブン）",
    url: "https://www.printing.ne.jp/support/common/pricelist.html",
  },
];

/** フチあり・フチなしはコンビニのコピー機側で決まる旨の案内 */
export const BORDER_GUIDE_LEAD =
  "フチあり・フチなしは、ファミリーマート・ローソン・ミニストップのマルチコピー機で印刷するときに選べます。";

/** セブンイレブンはフチなし印刷のみになる旨の注意 */
export const SEVEN_BORDERLESS_NOTICE =
  "セブンイレブンではフチなし印刷のみとなります。フチありで印刷したい場合は、ファミリーマート・ローソン・ミニストップをご利用ください。";

export const DEFAULT_NOTES: string[] = [
  "イラストは無料配布です。別途コンビニでの印刷料金がかかります。",
  "個人で楽しむ範囲でご利用ください。",
  "転売、無断転載、再配布、AI学習への利用は禁止します。",
  "コンビニによって対応する用紙や印刷形式が異なります。",
  "フチあり・フチなしは、ファミリーマート・ローソン・ミニストップのマルチコピー機で選べます。セブンイレブンではフチなし印刷のみとなります。",
  "QRコードや予約番号は更新される場合があります。印刷前に最新の情報をご確認ください。",
  "印刷時の設定によって画像の一部が切れる場合があります。",
];

/* ------------------------------------------------------------------
   企画データ
------------------------------------------------------------------ */

const XMAS_DIR = "/assets/netprint/christmas-2026";
const xmasSample = (id: string, alt: string): NetprintImage => ({
  src: `${XMAS_DIR}/sample-${id}.webp`,
  srcSmall: `${XMAS_DIR}/sample-${id}-640.webp`,
  width: 1200,
  height: 841,
  alt,
});

export const netprintCampaigns: NetprintCampaign[] = [
  {
    id: "christmas-2026",
    name: "Kohaku Christmas Gift 2026",
    status: "published",
    titleEn: "Kohaku Christmas Gift 2026",
    titleJa: "コハクからのクリスマスプレゼント",
    // 2026-12-22 21:00 に自動公開（閲覧者側の時計で切り替わる。再デプロイ不要）
    startAt: "2026-12-22T21:00:00+09:00",
    endAt: "2027-02-02T23:59:59+09:00",
    banner: {
      src: `${XMAS_DIR}/banner.webp`,
      srcSmall: `${XMAS_DIR}/banner-900.webp`,
      width: 1800,
      height: 600,
      alt: "Kohaku Christmas Gift 2026 — コハクからのクリスマスプレゼント。クリスマス限定イラストのネットプリントを配布中",
    },
    // OGP画像: 専用画像がないため、バナー全体を 1200×630 の台紙に収めたもの
    // （node tools/make-netprint-assets.mjs の ogp=… で生成。バナーは切り抜いていない）
    ogImage: `${XMAS_DIR}/ogp.png`,
    ogTitle: "コハクからのクリスマスプレゼント｜Christmas Gift 2026",
    ogDescription:
      "月白コハクから、いつも応援してくれているみんなへ。クリスマス限定イラストのネットプリントを配布中！",
    message: [
      "いつも応援してくれてありがとう！",
      "日頃の感謝の気持ちを込めて、みんなにクリスマスプレゼントを用意したよ！",
      "ぜひお迎えしてくれると嬉しいな🐯🌈",
    ],
    signature: "月白コハク",
    theme: "christmas",
    illustrations: [
      {
        id: "normal-text",
        name: "通常イラスト・文字あり",
        sample: xmasSample(
          "normal-text",
          "クリスマスイラスト（通常・文字あり）：雪の降る夜の街で、プレゼントの包みを持って手を差し出す月白コハク。Merry Christmas の文字入り",
        ),
        url: "https://letspri.com/j637r4wl5jcn",
        order: 1,
      },
      {
        id: "normal-plain",
        name: "通常イラスト・文字なし",
        sample: xmasSample(
          "normal-plain",
          "クリスマスイラスト（通常・文字なし）：雪の降る夜の街で、プレゼントの包みを持って手を差し出す月白コハク",
        ),
        url: "https://letspri.com/tz7hthq8hv9i",
        order: 2,
      },
      {
        id: "alt-text",
        name: "表情差分イラスト・文字あり",
        sample: xmasSample(
          "alt-text",
          "クリスマスイラスト（表情差分・文字あり）：目を細めて笑う月白コハク。Merry Christmas の文字入り",
        ),
        url: "https://letspri.com/ffnkisevz4b6",
        order: 3,
      },
      {
        id: "alt-plain",
        name: "表情差分イラスト・文字なし",
        sample: xmasSample(
          "alt-plain",
          "クリスマスイラスト（表情差分・文字なし）：目を細めて笑う月白コハク",
        ),
        url: "https://letspri.com/wpglqcwpep2z",
        order: 4,
      },
    ],
  },
];

/* ------------------------------------------------------------------
   ヘルパー
------------------------------------------------------------------ */

/** ビルド対象の企画（draft は開発サーバーでのみ表示） */
export const visibleCampaigns = (): NetprintCampaign[] =>
  netprintCampaigns.filter((c) => c.status === "published" || import.meta.env.DEV);

export const campaignPath = (c: NetprintCampaign): string => `/gift/${c.id}`;

export const sortedIllustrations = (c: NetprintCampaign): NetprintIllustration[] =>
  [...c.illustrations].sort((a, b) => a.order - b.order);

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

/** ISO日時を JST の「2027年2月2日(火) 23:59」形式にする（ビルド環境のタイムゾーンに依存しない） */
export function formatJst(iso: string): string {
  const t = new Date(new Date(iso).getTime() + 9 * 60 * 60 * 1000);
  const hh = String(t.getUTCHours()).padStart(2, "0");
  const mm = String(t.getUTCMinutes()).padStart(2, "0");
  return `${t.getUTCFullYear()}年${t.getUTCMonth() + 1}月${t.getUTCDate()}日(${WEEKDAYS[t.getUTCDay()]}) ${hh}:${mm}`;
}
