import JSZip from "jszip";
import { SaxesParser } from "saxes";

export const maxWordBytes = 4 * 1024 * 1024;

export async function readWord(file: ArrayBuffer, lesson?: number, markBold = false) {
  if (file.byteLength > maxWordBytes || file.byteLength < 22)
    throw Error("Tệp Word tối đa 4 MB.");
  const bytes = new DataView(file);
  let eocd = file.byteLength - 22;
  while (
    eocd >= Math.max(0, file.byteLength - 65557) &&
    bytes.getUint32(eocd, true) !== 0x06054b50
  )
    eocd--;
  if (
    eocd < 0 ||
    bytes.getUint32(eocd, true) !== 0x06054b50 ||
    bytes.getUint16(eocd + 4, true) !== 0 ||
    bytes.getUint16(eocd + 6, true) !== 0 ||
    bytes.getUint16(eocd + 20, true) + eocd + 22 !== file.byteLength
  )
    throw Error("Tệp Word không hợp lệ.");
  const entries = bytes.getUint16(eocd + 10, true);
  let pos = bytes.getUint32(eocd + 16, true);
  if (entries > 300 || bytes.getUint32(eocd + 12, true) + pos !== eocd)
    throw Error("Tệp Word có cấu trúc không được hỗ trợ.");
  let documentSize = 0;
  for (let index = 0; index < entries; index++) {
    if (pos + 46 > eocd || bytes.getUint32(pos, true) !== 0x02014b50)
      throw Error("Tệp Word không hợp lệ.");
    const nameLength = bytes.getUint16(pos + 28, true);
    const next =
      pos +
      46 +
      nameLength +
      bytes.getUint16(pos + 30, true) +
      bytes.getUint16(pos + 32, true);
    if (next > eocd) throw Error("Tệp Word không hợp lệ.");
    const name = new TextDecoder().decode(
      new Uint8Array(file, pos + 46, nameLength),
    );
    if (name === "word/document.xml") {
      if (documentSize) throw Error("Tệp Word có nội dung bị trùng.");
      documentSize = bytes.getUint32(pos + 24, true);
    }
    pos = next;
  }
  if (pos !== eocd || !documentSize || documentSize > 2 * 1024 * 1024)
    throw Error("Không tìm thấy nội dung Word hợp lệ hoặc nội dung quá lớn.");
  const zip = await JSZip.loadAsync(file);
  const entry = zip.file("word/document.xml");
  if (!entry) throw Error("Không tìm thấy nội dung Word.");
  // JSZip's browser build has no Node streams. Consume chunks on both platforms
  // so the decompressed-size guard runs before buffering the entire document.
  const stream = (entry as typeof entry & {
    internalStream(type: "uint8array"): JSZip.JSZipStreamHelper<Uint8Array>;
  }).internalStream("uint8array");
  const decoder = new TextDecoder();
  const parser = new SaxesParser({ xmlns: true });
  const namespace =
    "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  let text = "";
  let reading = false;
  let bold = false;
  let underline = false;
  let openUnderline = false;
  let images = 0;
  let count = 0;
  let paragraphStart = 0;
  let paragraphStyle = "";
  const sections: { number: number; start: number; images: number }[] = [];
  parser.on("doctype", () => {
    throw Error("XML của tài liệu không hợp lệ.");
  });
  parser.on("opentag", (tag) => {
    if (tag.uri !== namespace) return;
    if (tag.local === "p") {
      paragraphStart = text.length;
      paragraphStyle = "";
    }
    if (tag.local === "pStyle")
      paragraphStyle =
        Object.values(tag.attributes).find((attr) => attr.local === "val")
          ?.value ?? "";
    if (tag.local === "r") { bold = false; underline = false; }
    if (markBold && tag.local === "b")
      bold = !Object.values(tag.attributes).some(a => a.local === "val" && ["false","0","off"].includes(a.value));
    if (tag.local === "u")
      underline = Object.values(tag.attributes).some(
        (attr) => attr.local === "val" && attr.value !== "none",
      );
    if (tag.local === "drawing" || tag.local === "pict") {
      images++;
      text += "[HÌNH TRONG WORD]";
    }
    if (tag.local === "t") {
      reading = true;
      if (bold && !/^heading/i.test(paragraphStyle)) text += "**";
      if (underline) {
        text += "[GẠCH CHÂN: ";
        openUnderline = true;
      }
    }
    if (tag.local === "tab") text += "\t";
    if (tag.local === "br") text += "\n";
  });
  parser.on("text", (value) => {
    if (reading) text += value;
  });
  parser.on("closetag", (tag) => {
    if (tag.uri !== namespace) return;
    if (tag.local === "t") {
      if (bold && !/^heading/i.test(paragraphStyle)) text += "**";
      reading = false;
      if (openUnderline) {
        text += "]";
        openUnderline = false;
      }
    }
    if (tag.local === "p") {
      // Preserve the Word boundary for free-form Task names without "TASK 1".
      if (/^heading\s*3$/i.test(paragraphStyle)) {
        const title = text
          .slice(paragraphStart)
          .replace(/\[GẠCH CHÂN: ([^\]]+)\]/g, "$1")
          .replace(/[\r\n]+/g, " ")
          .trim();
        text =
          text.slice(0, paragraphStart) + (title ? "[Heading 3] " + title : "");
      }
      const heading = /^Lesson\s+(\d+)\s*[-:–—]/i.exec(
        text.slice(paragraphStart).trim(),
      );
      if (heading && /^heading\s*1$/i.test(paragraphStyle)) {
        sections.push({
          number: Number(heading[1]),
          start: paragraphStart,
          images,
        });
      }
      text += "\n";
    }
    if (tag.local === "tc") text += " | ";
    if (tag.local === "tr") text += "\n";
  });
  await new Promise<void>((resolve, reject) => {
    stream.on("data", (chunk: Uint8Array) => {
      try {
        count += chunk.length;
        if (count > documentSize)
          throw Error("Nội dung Word vượt kích thước khai báo.");
        parser.write(decoder.decode(chunk, { stream: true }));
        if (text.length > 65000)
          throw Error(
            "Vui lòng chia tệp Word thành các Lesson nhỏ hơn (tối đa 65.000 ký tự).",
          );
      } catch (error) {
        stream.pause();
        reject(error);
      }
    });
    stream.on("error", reject);
    stream.on("end", () => {
      try {
        parser.write(decoder.decode()).close();
        resolve();
      } catch (error) {
        reject(error);
      }
    });
    stream.resume();
  });
  if (!text.trim()) throw Error("Tệp Word chưa có nội dung văn bản.");
  if (lesson !== undefined && sections.length) {
    const index = sections.findIndex((section) => section.number === lesson);
    if (index < 0)
      throw Error(`Không tìm thấy Lesson ${lesson} trong tệp Word.`);
    const first = sections[index];
    const next = sections[index + 1];
    return {
      text: text.slice(first.start, next?.start).trim(),
      images: (next?.images ?? images) - first.images,
    };
  }
  return { text: text.trim(), images };
}
