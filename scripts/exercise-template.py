"""Run with python-docx from the repository root."""
import json
from pathlib import Path
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.enum.text import WD_ALIGN_PARAGRAPH

types=json.loads(Path("v2/lib/types.json").read_text())
d=Document()
section=d.sections[0]
section.page_height=Cm(29.7)
section.page_width=Cm(21)
section.left_margin=section.right_margin=Cm(2.25)
section.top_margin=section.bottom_margin=Cm(2.4)
normal=d.styles["Normal"]
normal.font.name="Calibri"
normal.font.size=Pt(11.5)
normal.font.color.rgb=RGBColor.from_string("193357")
normal.paragraph_format.space_after=Pt(6)
normal.paragraph_format.line_spacing=1.2
def run(p,s,size=11,color="1556BA",bold=True):
 r=p.add_run(s)
 r.bold=bold
 r.font.size=Pt(size)
 r.font.color.rgb=RGBColor.from_string(color)
 return r
run(section.header.paragraphs[0],"ECORP    /    ENGLISH                                   LMS     •     WORKSHEET STUDIO",10)
foot=section.footer.paragraphs[0]
run(foot,"Chọn Type trong Word  •  Giữ số câu khớp Answer Key  •  Mỗi tệp một Lesson      /    ",9,"47678A",False)
field=OxmlElement("w:fldSimple")
field.set(qn("w:instr"),"PAGE")
foot._p.append(field)
def line(s):return d.add_paragraph(s)
def heading(s,page=False):
 p=d.add_heading(level=2 if s.startswith("PART ") else 1)
 p.paragraph_format.space_before=Pt(0)
 p.paragraph_format.page_break_before=page
 p.paragraph_format.keep_with_next=True
 run(p,s,19,"093D89")
def element(tag,**attrs):
 e=OxmlElement('w:'+tag)
 for k,v in attrs.items():e.set(qn('w:'+k),str(v))
 return e
counter=0
def dropdown(value):
 global counter
 counter+=1
 p=d.add_paragraph()
 run(p,"Type: ",11,"466583")
 sdt=element('sdt')
 prop=element('sdtPr')
 prop.append(element('alias',val="Chọn dạng bài"))
 prop.append(element('tag',val="ecorp-type"))
 prop.append(element('id',val=4800+counter))
 menu=element('dropDownList')
 for t in types:menu.append(element('listItem',displayText=t,value=t))
 prop.append(menu)
 sdt.append(prop)
 content=element('sdtContent')
 r=run(p,value,11,"075CC0")
 r._r.get_or_add_rPr().append(element('shd',fill="E6F1FF"))
 content.append(r._r)
 sdt.append(content)
 p._p.append(sdt)
def task(n,r,f,name=""):
 p=d.add_heading(level=3)
 p.paragraph_format.space_before=Pt(10)
 p.paragraph_format.keep_with_next=True
 run(p,f"TASK {n} – Questions {r}" + (" – "+name if name else ""),14)
 dropdown(f)
heading("PART 1 – READING")
run(d.add_paragraph(),"The library of things",14,"10796A")
line("On Saturday mornings, residents of Brookdale can borrow tools from their local library. The service began in 2022 with a small collection of gardening equipment. Today it also offers sewing machines and camping gear.")
line("Members pay an annual fee of £12. They can reserve items online, but they must collect them in person. Volunteers run a free repair workshop on the first Saturday of each month.")
task(1,"1–2","Single Choice","Finding specific information")
line("Description: Read the passage about the library of things.")
line("Instructions: Choose ONE correct answer, A, B or C.")
line("1. What did the library lend when the service first opened?")
for s in ["A. Camping gear","B. Gardening equipment","C. Sewing machines"]:line(s)
line("2. How often does the repair workshop take place?")
for s in ["A. Once a month","B. Every Saturday","C. Twice a year"]:line(s)
task(2,"3–4","True False Not Given")
line("Instructions: Write TRUE, FALSE or NOT GIVEN.")
line("3. Members can book equipment online.")
line("4. The library delivers equipment to members’ homes.")
heading("PART 2 – READING",True)
line("The Riverside language club meets on Tuesdays in Room 14. Beginners practise speaking in pairs. The advanced group holds debates. An optional writing class runs on Fridays.")
task(1,"1–2","Table Completion")
line("Instructions: Complete the table. Use ONE WORD OR A NUMBER for each answer.")
line("Maximum words: 1")
table=d.add_table(rows=0,cols=2)
table.style="Table Grid"
for i,row in enumerate([("Club information","Details"),("Meeting day","(1) ______"),("Room number","(2) ______")]):
 for c,t in zip(table.add_row().cells,row):
  c._tc.get_or_add_tcPr().append(element("shd",fill="1253A7" if not i else "F1F6FD"))
  p=c.paragraphs[0]
  p.paragraph_format.space_before=Pt(5)
  run(p,t,11,"FFFFFF" if not i else "193357",not i)
task(2,"3–4","Matching")
line("Instructions: Match each group with the activity it does.")
line("Bank: Pair work | Debates | Translation")
line("3. Beginners")
line("4. Advanced learners")
heading("PART 3 – WRITING")
dropdown("Writing")
line("Minimum words: 150")
line("1. Some people prefer to learn a language in a group, while others prefer to study alone. Discuss both views and give your own opinion. Write at least 150 words.")
heading("ANSWER KEY",True)
for n,ans in enumerate([["B","A","TRUE","FALSE"],["Tuesdays / Tuesday","14","A","B"],["Self"]],1):
 run(d.add_heading(level=2),"PART "+str(n),14)
 for i,a in enumerate(ans,1):line(f"{i}. {a}")
d.core_properties.title="ECORP English • Mẫu đề bài tập LMS"
d.save("v2/public/templates/ECORP-Worksheet.docx")

# Companion sheet for authors. Export as PDF with LibreOffice.
from docx import Document
from tempfile import TemporaryDirectory
from subprocess import run as execute
d=Document()
section=d.sections[0]
section.page_width=Cm(21)
section.page_height=Cm(29.7)
section.left_margin=section.right_margin=Cm(1.8)
section.top_margin=section.bottom_margin=Cm(1.8)
d.styles["Normal"].font.name="Calibri"
d.styles["Normal"].font.size=Pt(10.5)
run(d.add_paragraph(),"ECORP     /     LMS                                           HƯỚNG DẪN SOẠN ĐỀ",10)
heading("Nhập bài tập từ Word")
line("Mở file mẫu bằng Word trên máy tính. Sao chép cả khối Task để giữ danh sách Type. Mỗi đề dùng một file .docx. Gõ số câu trực tiếp, tránh đánh số tự động.")
run(d.add_paragraph(),"01   •   Cấu trúc",13)
line("PART 1 – READING   →   Nội dung chung   →   TASK 1 – Questions 1–5   →   Type   →   Câu hỏi\nPART dùng Heading 2, TASK dùng Heading 3. Tên Task là toàn bộ dòng Heading 3. Có thể thêm Description: sau Type. Nếu không có Task, đặt Type sau nội dung Part.")
run(d.add_paragraph(),"02   •   Cách nhập và ghi đáp án",13)
rows=[["Type","Nội dung trong đề","Answer Key"]]
for row in Path("docs/v2/word.md").read_text().splitlines():
 if row.startswith("| ") and not row.startswith("| Type"):
  rows.append([s.strip().replace("∣","|") for s in row.replace("\\|","∣").strip("|").split("|")])
assert [row[0] for row in rows[1:]]==list(types)
table=d.add_table(rows=0,cols=3)
table.autofit=False
for col,width in zip(table.columns,[4.6,9.4,3.4]):col.width=Cm(width)
for i,row in enumerate(rows):
 for c,t in zip(table.add_row().cells,row):
  c._tc.get_or_add_tcPr().append(element("shd",fill="1253A7" if not i else "EDF4FF" if i%2 else "F8FAFE"))
  p=c.paragraphs[0]
  p.paragraph_format.space_before=Pt(4)
  p.paragraph_format.space_after=Pt(4)
  run(p,t,9.5,"FFFFFF" if not i else "193357",not i)
run(d.add_paragraph(),"03   •   Trước khi lưu",13)
line("Ghi ANSWER KEY trên dòng riêng, sau đó ghi PART 1, PART 2… với từng đáp án theo số câu. Có thể dùng file đáp án riêng. Tổng dung lượng tối đa 4 MB.")
line("Kiểm tra Preview và Key Answers. Chèn lại ảnh, audio nếu có. AI hoặc Self chỉ là cấu hình dự kiến cho câu mở. Lưu nháp chưa giao bài cho lớp.")
with TemporaryDirectory() as tmp:
 path=Path(tmp)/"ECORP-Word-Guide.docx"
 d.save(path)
 execute(["soffice","-env:UserInstallation="+(Path(tmp)/"office").as_uri(),"--headless","--convert-to","pdf","--outdir","v2/public/templates",str(path)],check=True)
