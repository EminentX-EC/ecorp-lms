"use client";

import { useState, useTransition } from "react";
import { useEditor, EditorContent, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { TextStyle, Color } from "@tiptap/extension-text-style";
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Link2,
  ImagePlus,
  Eye,
  Save,
  ChevronRight,
} from "lucide-react";
import { PortalLink } from "@/features/portal/portal-link";
import { saveLessonContent } from "./lesson-actions";
import "../learning/persisted-lesson.css";
import "../learning/lesson-content.css";

export function LessonEditor({
  version,
  number,
  courseTitle,
  title,
  initialHtml,
  initialRevision,
}: {
  version: string;
  number: number;
  courseTitle: string;
  title: string;
  initialHtml: string;
  initialRevision: number;
}) {
  const [revision, setRevision] = useState(initialRevision);
  const [preview, setPreview] = useState(false);
  const [pending, start] = useTransition();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: { openOnClick: false, autolink: false },
        blockquote: false,
        codeBlock: false,
        horizontalRule: false,
        code: false,
        strike: false,
        underline: false,
      }),
      Image.configure({ allowBase64: false }),
      TextStyle,
      Color,
    ],
    immediatelyRender: false,
    content: initialHtml,
    editorProps: {
      attributes: {
        class: "lesson-rich-text",
        "aria-label": "Nội dung bài học",
      },
    },
  });
  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      bold: current?.isActive("bold") ?? false,
      italic: current?.isActive("italic") ?? false,
      bullets: current?.isActive("bulletList") ?? false,
      numbers: current?.isActive("orderedList") ?? false,
      heading: current?.isActive("heading", { level: 2 })
        ? "2"
        : current?.isActive("heading", { level: 3 })
          ? "3"
          : "p",
    }),
  });

  function insertUrl(kind: "link" | "image") {
    if (!editor) return;
    const currentHref =
      kind === "link" ? editor.getAttributes("link").href : "";
    const value = window.prompt(
      kind === "link"
        ? "Địa chỉ liên kết (để trống để gỡ liên kết)"
        : "Địa chỉ ảnh HTTPS",
      currentHref ?? "",
    );
    if (value === null) return;
    const url = value.trim();
    if (kind === "link" && !url) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    try {
      const parsed = new URL(url);
      if (
        !(
          kind === "image" ? ["https:"] : ["http:", "https:", "mailto:"]
        ).includes(parsed.protocol)
      )
        throw Error();
    } catch {
      setError(
        kind === "image"
          ? "Nhập địa chỉ ảnh bắt đầu bằng https://."
          : "Liên kết không hợp lệ.",
      );
      return;
    }
    setError("");
    if (kind === "image") {
      const alt = window.prompt("Mô tả ảnh (không bắt buộc)") ?? "";
      editor.chain().focus().setImage({ src: url, alt }).run();
    } else if (editor.state.selection.empty && !editor.isActive("link")) {
      editor
        .chain()
        .focus()
        .insertContent({
          type: "text",
          text: url,
          marks: [{ type: "link", attrs: { href: url } }],
        })
        .run();
    } else {
      editor
        .chain()
        .focus()
        .extendMarkRange("link")
        .setLink({ href: url })
        .run();
    }
  }

  function save() {
    if (!editor || pending) return;
    setMessage("");
    setError("");
    const html = editor.isEmpty ? "" : editor.getHTML();
    start(async () => {
      try {
        const result = await saveLessonContent({
          version,
          number,
          html,
          revision,
        });
        if (result.error) setError(result.error);
        else if (typeof result.revision === "number") {
          setRevision(result.revision);
          setMessage("Đã lưu bài học.");
        }
      } catch {
        setError("Kết nối bị gián đoạn. Hãy thử lưu lại.");
      }
    });
  }

  return (
    <div className="assignment-page assignment-player lesson-content-page">
      <div className="assignment-navigation">
        <nav className="assignment-breadcrumb" aria-label="Đường dẫn bài học">
          <PortalLink href="/admin/training/assignments">Đào tạo</PortalLink>
          <ChevronRight size={12} aria-hidden="true" />
          <PortalLink href={`/admin/training/assignments?course=${version}`}>
            {courseTitle}
          </PortalLink>
          <ChevronRight size={12} aria-hidden="true" />
          <h1 className="lesson-breadcrumb-title" aria-current="page">
            Lesson {number}: {title}
          </h1>
        </nav>
        <div className="assignment-controls lesson-editor-actions">
          <button
            type="button"
            className="assignment-lesson-list"
            disabled={!editor}
            aria-pressed={preview}
            onClick={() => {
              editor?.setEditable(preview);
              setPreview(!preview);
            }}
          >
            <Eye size={16} />
            {preview ? "Về soạn bài" : "Xem trước"}
          </button>
          <button
            type="button"
            className="lesson-save"
            disabled={!editor || pending}
            onClick={save}
          >
            <Save size={16} />
            {pending ? "Đang lưu…" : "Lưu bài học"}
          </button>
        </div>
      </div>
      {error && (
        <p className="lesson-editor-error" role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className="lesson-editor-status" role="status">
          {message}
        </p>
      )}
      <section
        className="lesson-editor-card"
        aria-label={preview ? "Xem trước nội dung" : "Soạn nội dung bài học"}
      >
        <div hidden={preview}>
          <div
            className="lesson-editor-toolbar"
            role="group"
            aria-label="Định dạng nội dung"
          >
            <select
              aria-label="Kiểu đoạn văn"
              value={state?.heading ?? "p"}
              disabled={!editor}
              onChange={(event) => {
                const value = event.currentTarget.value;
                if (value === "p") editor?.chain().focus().setParagraph().run();
                else
                  editor
                    ?.chain()
                    .focus()
                    .setHeading({ level: value === "2" ? 2 : 3 })
                    .run();
              }}
            >
              <option value="p">Đoạn văn</option>
              <option value="2">Tiêu đề chính</option>
              <option value="3">Tiêu đề phụ</option>
            </select>
            <button
              type="button"
              aria-label="Đậm"
              aria-pressed={state?.bold}
              disabled={!editor}
              onClick={() => editor?.chain().focus().toggleBold().run()}
            >
              <Bold size={16} />
            </button>
            <button
              type="button"
              aria-label="Nghiêng"
              aria-pressed={state?.italic}
              disabled={!editor}
              onClick={() => editor?.chain().focus().toggleItalic().run()}
            >
              <Italic size={16} />
            </button>
            <label className="lesson-text-color">
              <span>A</span>
              <input
                type="color"
                aria-label="Màu chữ"
                disabled={!editor}
                defaultValue="#0c4fb3"
                onChange={(event) =>
                  editor
                    ?.chain()
                    .focus()
                    .setColor(event.currentTarget.value)
                    .run()
                }
              />
            </label>
            <button
              type="button"
              aria-label="Danh sách dấu đầu dòng"
              aria-pressed={state?.bullets}
              disabled={!editor}
              onClick={() => editor?.chain().focus().toggleBulletList().run()}
            >
              <List size={16} />
            </button>
            <button
              type="button"
              aria-label="Danh sách đánh số"
              aria-pressed={state?.numbers}
              disabled={!editor}
              onClick={() => editor?.chain().focus().toggleOrderedList().run()}
            >
              <ListOrdered size={16} />
            </button>
            <button
              type="button"
              aria-label="Chèn liên kết"
              disabled={!editor}
              onClick={() => insertUrl("link")}
            >
              <Link2 size={16} />
            </button>
            <button
              type="button"
              aria-label="Chèn ảnh"
              disabled={!editor}
              onClick={() => insertUrl("image")}
            >
              <ImagePlus size={16} />
            </button>
          </div>
        </div>
        {preview && editor?.isEmpty && (
          <p className="lesson-reading">Chưa có nội dung bài học.</p>
        )}
        <EditorContent
          editor={editor}
          className={preview ? "lesson-reading" : ""}
          hidden={preview && editor?.isEmpty}
        />
      </section>
    </div>
  );
}
