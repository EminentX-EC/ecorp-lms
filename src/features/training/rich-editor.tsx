"use client";
import { ContentLoader } from "@/components/loading";

import { useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { Node, mergeAttributes } from "@tiptap/core";
import { EditorContent, NodeViewWrapper, ReactNodeViewRenderer, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { Color, TextStyle } from "@tiptap/extension-text-style";
import { AudioLines, Headphones, Bold, ImagePlus, Italic, Link2, List, ListOrdered, Underline, Video, X } from "lucide-react";
import { EmbeddedMedia } from "@/features/learning/embedded-media";
import { audioPathPattern, driveVideoId, youtubeIdPattern, youtubeVideoId } from "@/features/learning/rich-media";
import { prepareExerciseAudio } from "./exercises/actions";
import type { ExerciseScope } from "./exercises/model";
import "../learning/lesson-content.css";

import { hostedMp3 } from "../learning/rich-media";

const MediaNode = Node.create({
  name: "inlineMedia",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      youtube: {
        default: null, parseHTML: (el) => el.getAttribute("data-youtube-video"),
        renderHTML: ({ youtube }) => youtube ? { "data-youtube-video": youtube } : {},
      },
      video: {
        default: null, parseHTML: (el) => el.getAttribute("data-drive-video"),
        renderHTML: ({ video }) => video ? { "data-drive-video": video } : {},
      },
      mp3: { default: null, parseHTML: el => hostedMp3(el.getAttribute("data-mp3") ?? ""), renderHTML: ({mp3}) => mp3 ? {"data-mp3": mp3} : {} },
      driveAudio: {
        default: null, parseHTML: (el) => el.getAttribute("data-drive-audio"),
        renderHTML: ({ driveAudio }) => driveAudio ? { "data-drive-audio": driveAudio } : {},
      },
      audio: {
        default: null, parseHTML: (el) => el.getAttribute("data-exercise-audio"),
        renderHTML: ({ audio }) => audio ? { "data-exercise-audio": audio } : {},
      },
    };
  },
  parseHTML() {
    return [
      { tag: "div[data-youtube-video]", getAttrs: (el) => youtubeIdPattern.test(el.getAttribute("data-youtube-video") ?? "") ? null : false },
      { tag: "div[data-drive-video]", getAttrs: (el) => /^[A-Za-z0-9_-]{10,150}$/.test(el.getAttribute("data-drive-video") ?? "") ? null : false },
      { tag: "div[data-mp3]" },
      { tag: "div[data-drive-audio]", getAttrs: (el) => /^[A-Za-z0-9_-]{10,150}$/.test(el.getAttribute("data-drive-audio") ?? "") ? null : false },
      { tag: "div[data-exercise-audio]", getAttrs: (el) => audioPathPattern.test(el.getAttribute("data-exercise-audio") ?? "") ? null : false },
    ];
  },
  renderHTML({ HTMLAttributes }) { return ["div", mergeAttributes(HTMLAttributes)]; },
  addNodeView() {
    return ReactNodeViewRenderer(({ node, deleteNode, selected }) => (
      <NodeViewWrapper contentEditable={false} className="author-media-block" data-selected={selected}>
        <EmbeddedMedia mp3={node.attrs.mp3} youtube={node.attrs.youtube} driveAudio={node.attrs.driveAudio} video={node.attrs.video} audio={node.attrs.audio} />
        <button type="button" aria-label="Xóa media khỏi nội dung" onClick={deleteNode}><X size={16} /></button>
      </NodeViewWrapper>
    ));
  },
});

export function RichEditor({ initialHtml, label, scope, onChange }: {
  initialHtml: string;
  label: string;
  scope?: ExerciseScope;
  onChange: (html: string) => void;
}) {
  const [status, setStatus] = useState("");
  const [uploading, setUploading] = useState(false);
  const [audioLink, setAudioLink] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false, autolink: false },
        blockquote: false, codeBlock: false, horizontalRule: false, code: false, strike: false }),
      Image.configure({ allowBase64: false }), TextStyle, Color, MediaNode,
    ],
    immediatelyRender: false,
    content: initialHtml,
    editorProps: { attributes: { class: "lesson-rich-text", "aria-label": label } },
    onUpdate: ({ editor }) => onChange(editor.isEmpty ? "" : editor.getHTML()),
  });
  const state = useEditorState({
    editor, selector: ({ editor: active }) => ({
      heading: active?.isActive("heading", { level: 2 }) ? "2" : active?.isActive("heading", { level: 3 }) ? "3" : "p",
      bold: active?.isActive("bold") ?? false,
      italic: active?.isActive("italic") ?? false,
      underline: active?.isActive("underline") ?? false,
      list: active?.isActive("bulletList") ?? false,
      ordered: active?.isActive("orderedList") ?? false,
    }),
  });

  function insertDriveAudio() {
    const driveAudio = driveVideoId(audioLink ?? "");
    const mp3 = hostedMp3(audioLink ?? "");
    if ((!driveAudio && !mp3) || !editor) {
      setStatus("Dán link MP3 trực tiếp hoặc link Google Drive.");
      return;
    }
    editor.chain().focus().insertContentAt(editor.state.selection.to, {
      type: "inlineMedia", attrs: { driveAudio, mp3 },
    }).run();
    setAudioLink(null);
    setStatus("");
  }

  function insert(kind: "link" | "image" | "video") {
    if (!editor) return;
    const value = window.prompt(
      kind === "link" ? "Địa chỉ liên kết (để trống để gỡ)" : kind === "image" ? "Địa chỉ ảnh HTTPS" : "Dán liên kết video YouTube hoặc Google Drive",
      kind === "link" ? editor.getAttributes("link").href ?? "" : "",
    );
    if (value === null) return;
    setStatus("");
    if (kind === "link" && !value.trim()) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    if (kind === "video") {
      const video = driveVideoId(value);
      const youtube = youtubeVideoId(value);
      if (!video && !youtube) {
        setStatus("Dùng liên kết HTTPS của một video YouTube hoặc một tệp Google Drive.");
        return;
      }
      editor.chain().focus().insertContentAt(editor.state.selection.to, { type: "inlineMedia", attrs: { video, youtube } }).run();
      return;
    }
    try {
      const url = new URL(value.trim());
      if (!(kind === "image" ? ["https:"] : ["http:", "https:", "mailto:"]).includes(url.protocol)) throw Error();
      if (kind === "image") {
        const alt = window.prompt("Mô tả ảnh") ?? "";
        editor.chain().focus().setImage({ src: url.href, alt }).run();
      } else if (editor.state.selection.empty && !editor.isActive("link")) {
        editor.chain().focus().insertContent({ type: "text", text: url.href, marks: [{ type: "link", attrs: { href: url.href } }] }).run();
      } else editor.chain().focus().extendMarkRange("link").setLink({ href: url.href }).run();
    } catch { setStatus("Đường dẫn không hợp lệ."); }
  }

  async function upload(file?: File) {
    if (!file || !scope || !editor || uploading) return;
    if (!/\.mp3$/i.test(file.name) || file.size > 15 * 1024 * 1024 || !file.size) {
      setStatus("Chọn file MP3 tối đa 15 MB."); return;
    }
    setUploading(true);
    setStatus("");
    try {
      const prepared = await prepareExerciseAudio(scope);
      if (!prepared.token || !prepared.path || !prepared.config) throw Error(prepared.error);
      const db = createClient(prepared.config.url, prepared.config.publishableKey, {
        auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
      });
      const { error } = await db.storage.from("exercise-audio").uploadToSignedUrl(prepared.path, prepared.token, file, { contentType: "audio/mpeg" });
      if (error) throw Error("Chưa tải được audio.");
      if (!editor.isDestroyed) editor.chain().focus().insertContentAt(
        editor.state.selection.to, { type: "inlineMedia", attrs: { audio: prepared.path } },
      ).run();
    } catch (error) { setStatus(error instanceof Error ? error.message : "Chưa tải được audio."); }
    finally { setUploading(false); }
  }

  return <div className="lesson-editor-card author-rich-editor">
    <div className="lesson-editor-toolbar" aria-label="Định dạng nội dung">
      <select aria-label="Kiểu đoạn văn" value={state?.heading ?? "p"} onChange={(event) => {
        if (event.target.value === "p") editor?.chain().focus().setParagraph().run();
        else editor?.chain().focus().setHeading({ level: event.target.value === "2" ? 2 : 3 }).run();
      }}>
        <option value="p">Chữ thường</option><option value="2">Tiêu đề</option><option value="3">Tiêu đề phụ</option>
      </select>
      <button type="button" aria-label="In đậm" aria-pressed={state?.bold} onClick={() => editor?.chain().focus().toggleBold().run()}><Bold size={16} /></button>
      <button type="button" aria-label="In nghiêng" aria-pressed={state?.italic} onClick={() => editor?.chain().focus().toggleItalic().run()}><Italic size={16} /></button>
      <button type="button" aria-label="Gạch chân" aria-pressed={state?.underline} onClick={() => editor?.chain().focus().toggleUnderline().run()}><Underline size={16} /></button>
      <label className="lesson-text-color">A<input type="color" aria-label="Màu chữ" defaultValue="#132646" onChange={(e) => editor?.chain().focus().setColor(e.target.value).run()} /></label>
      <button type="button" aria-label="Danh sách dấu đầu dòng" aria-pressed={state?.list} onClick={() => editor?.chain().focus().toggleBulletList().run()}><List size={16} /></button>
      <button type="button" aria-label="Danh sách đánh số" aria-pressed={state?.ordered} onClick={() => editor?.chain().focus().toggleOrderedList().run()}><ListOrdered size={16} /></button>
      <button type="button" aria-label="Chèn liên kết" onClick={() => insert("link")}><Link2 size={16} /></button>
      <button type="button" aria-label="Chèn ảnh" onClick={() => insert("image")}><ImagePlus size={16} /></button>
      <button type="button" aria-label="Chèn video YouTube hoặc Google Drive" title="Chèn video YouTube hoặc Google Drive" onClick={() => insert("video")}><Video size={16} /></button>
      {scope && <>
        <button type="button" className="drive-audio-trigger" aria-expanded={audioLink !== null}
          onClick={() => { setStatus(""); setAudioLink(audioLink === null ? "" : null); }}>
          <Headphones size={16} /> Link audio
        </button>
        <input ref={fileInput} hidden type="file" accept=".mp3,audio/mpeg" onChange={(e) => {
          const file = e.currentTarget.files?.[0]; e.currentTarget.value = ""; void upload(file);
        }} />
        <button type="button" title="Tải MP3 từ máy" aria-label="Tải audio" disabled={uploading} onClick={() => fileInput.current?.click()}><AudioLines size={16} /></button>
      </>}
    </div>
    {scope && audioLink !== null && (
      <div className="drive-audio-input">
        <input autoFocus aria-label="Liên kết audio" placeholder="Dán link MP3 hoặc Google Drive"
          value={audioLink} onChange={e => { setStatus(""); setAudioLink(e.target.value); }}
          onKeyDown={e => {
            if (e.key === "Enter") { e.preventDefault(); insertDriveAudio(); }
            if (e.key === "Escape") { e.stopPropagation(); setAudioLink(null); setStatus(""); }
          }} />
        <button type="button" className="exercise-secondary" onClick={insertDriveAudio}>Chèn audio</button>
        <small>Dùng link HTTPS trực tiếp tới file MP3 để bật điều chỉnh tốc độ.</small>
      </div>
    )}
    {uploading && <ContentLoader label="Đang tải audio" compact />}
    {status && <p role="alert">{status}</p>}
    <EditorContent editor={editor} />
  </div>;
}
