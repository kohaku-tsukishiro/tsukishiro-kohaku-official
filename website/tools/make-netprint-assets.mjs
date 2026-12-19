/**
 * ネットプリント企画の掲載用画像（バナー・サンプル）生成スクリプト
 *
 * 配布用の高解像度イラストはサイトに置かず、縮小したサンプルだけを
 * public/assets/netprint/<企画ID>/ に WebP で書き出す。
 * 行うのは「縮小」と「WebP変換」のみ（トリミング・加工・合成はしない）。
 *
 * 使い方:
 *   node tools/make-netprint-assets.mjs <企画ID> <元画像フォルダ> \
 *     banner=<ファイル名の一部> [ogp=<ファイル名の一部>] <イラストID>=<ファイル名の一部> ...
 *
 * 例（Christmas Gift 2026）:
 *   node tools/make-netprint-assets.mjs christmas-2026 "../../クリスマス/画像" \
 *     banner=TSUKISHIRO normal-text=通常文字あり normal-plain=通常文字無し \
 *     alt-text=表情差分文字あり alt-plain=表情差分文字無し
 *
 * 出力:
 *   banner.webp / banner-900.webp      … トップ用バナー（3:1、元サイズと半分）
 *   ogp.png                            … OGP画像（指定時のみ。1200×630。比率が違う画像は切り抜かず、
 *                                        全体を収めて上下左右を画像の端の色で埋める）
 *   sample-<イラストID>.webp           … 掲載用サンプル（長辺1200px）
 *   sample-<イラストID>-640.webp       … 同・小サイズ（長辺640px）
 *
 * ファイル名は「一部一致」で探す（日本語ファイル名の濁点がNFD分解形でも一致するよう正規化）。
 */
import sharp from "sharp";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";
import { mkdir, readdir, stat } from "node:fs/promises";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const [campaignId, srcDirArg, ...pairs] = process.argv.slice(2);

if (!campaignId || !srcDirArg || pairs.length === 0) {
  console.error("使い方: node tools/make-netprint-assets.mjs <企画ID> <元画像フォルダ> banner=<名前の一部> <イラストID>=<名前の一部> ...");
  process.exit(1);
}

const srcDir = resolve(process.cwd(), srcDirArg);
const outDir = join(root, "public", "assets", "netprint", campaignId);
const files = (await readdir(srcDir)).filter((f) => /\.(png|jpe?g|webp|tiff?)$/i.test(f));
const norm = (s) => s.normalize("NFC");

function find(part) {
  const hits = files.filter((f) => norm(f).includes(norm(part)));
  if (hits.length !== 1) {
    throw new Error(`「${part}」に一致するファイルが ${hits.length} 件です（1件に絞れる名前を指定してください）: ${hits.join(", ")}`);
  }
  return join(srcDir, hits[0]);
}

async function report(file) {
  const m = await sharp(file).metadata();
  const s = await stat(file);
  console.log(`  ${file.slice(root.length + 1)}  ${m.width}×${m.height}  ${(s.size / 1024).toFixed(0)} KB`);
}

await mkdir(outDir, { recursive: true });

for (const pair of pairs) {
  const eq = pair.indexOf("=");
  if (eq < 1) throw new Error(`引数の形式が不正です: ${pair}`);
  const key = pair.slice(0, eq);
  const src = find(pair.slice(eq + 1));
  const meta = await sharp(src).metadata();
  console.log(`${key}: ${src} (${meta.width}×${meta.height})`);

  if (key === "banner") {
    // 元サイズ（最大1800px幅）と、スマートフォン向けの半分サイズ
    for (const [w, name] of [[1800, "banner.webp"], [900, "banner-900.webp"]]) {
      const out = join(outDir, name);
      await sharp(src).resize({ width: w, withoutEnlargement: true }).webp({ quality: 84 }).toFile(out);
      await report(out);
    }
  } else if (key === "ogp") {
    // SNSクローラーはWebP非対応のものがあるためPNGのまま（縮小のみ）
    const out = join(outDir, "ogp.png");
    // 比率が合わない画像（3:1のバナーなど）は切り抜かず全体を収め、余白は画像の上下端の平均色で埋める
    const edge = async (top) => {
      const { data } = await sharp(src)
        .extract({ left: 0, top, width: meta.width, height: 4 })
        .resize(1, 1, { fit: "fill" })
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      return [data[0], data[1], data[2]];
    };
    const [a, b] = [await edge(0), await edge(meta.height - 4)];
    const background = { r: (a[0] + b[0]) >> 1, g: (a[1] + b[1]) >> 1, b: (a[2] + b[2]) >> 1, alpha: 1 };
    await sharp(src)
      .resize({ width: 1200, height: 630, fit: "contain", background })
      .flatten({ background })
      .png({ compressionLevel: 9 })
      .toFile(out);
    await report(out);
  } else {
    for (const [edge, name] of [[1200, `sample-${key}.webp`], [640, `sample-${key}-640.webp`]]) {
      const out = join(outDir, name);
      await sharp(src)
        .resize({ width: edge, height: edge, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 82 })
        .toFile(out);
      await report(out);
    }
  }
}

console.log(`\n出力先: ${outDir}`);
