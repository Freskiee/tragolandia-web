import { createHash } from "node:crypto";
// Cargar el módulo nativo desde la instalación de Node, sin enlaces de Turbopack en Windows.
const sharp: typeof import("sharp").default = process
  .getBuiltinModule("node:module")
  .createRequire(process.cwd() + "/package.json")("sharp");
export async function optimize(file: File, kind: string) {
  if (file.size < 64 || file.size > 4000000) throw Error("size");
  let bytes: Buffer = Buffer.from(await file.arrayBuffer()),
    ext = "",
    contentType = "";
  if (kind === "image") {
    const image = sharp(bytes, { limitInputPixels: 50000000, failOn: "warning" });
    const meta = await image.metadata();
    if (
      !["jpeg", "png", "webp"].includes(meta.format) ||
      "image/" + meta.format !== file.type ||
      (meta.pages ?? 1) > 1 ||
      Math.min(meta.width, meta.height) < 32
    )
      throw Error("image");
    bytes = await image
      .rotate()
      .resize({ width: 1920, height: 1920, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 88, alphaQuality: 100 })
      .toBuffer();
    ext = "webp";
    contentType = "image/webp";
  } else if (kind === "video") {
    const marker = bytes.indexOf("tkhd");
    if (
      file.type !== "video/mp4" ||
      bytes.toString("ascii", 4, 8) !== "ftyp" ||
      !bytes.includes("moov") ||
      !bytes.includes("mdat") ||
      !bytes.includes("avc1") ||
      marker < 4
    )
      throw Error("video");
    const offset = marker + (bytes[marker + 4] === 1 ? 92 : 80);
    const w = bytes.readUInt32BE(offset) / 65536,
      h = bytes.readUInt32BE(offset + 4) / 65536;
    if (Math.max(w, h) > 1920 || Math.min(w, h) < 32 || w * h > 2073600) throw Error("video");
    ext = "mp4";
    contentType = "video/mp4";
  } else {
    const at =
      bytes.toString("ascii", 0, 3) === "ID3"
        ? 10 + bytes.subarray(6, 10).reduce((n, b) => n * 128 + (b & 127), 0)
        : 0;
    if (
      file.type !== "audio/mpeg" ||
      bytes[at] !== 255 ||
      (bytes[at + 1] & 230) !== 226 ||
      (bytes[at + 2] & 12) === 12
    )
      throw Error("audio");
    ext = "mp3";
    contentType = "audio/mpeg";
  }
  if (bytes.length > 4000000) throw Error("size");
  const name = createHash("sha256").update(bytes).digest("hex") + "." + ext;
  return { bytes, name, contentType };
}
