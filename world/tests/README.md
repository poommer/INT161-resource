# Countries API — Offline Test Runner (100 คะแนน)

ชุดทดสอบเฉพาะข้อ 2.2 ไม่ทดสอบ `/student-info`, `ip`, `time`, Secret Key หรือ Identity Verification

## วิธีใช้งาน

- ใช้ Node.js 18+ (ไม่ต้องติดตั้ง package เพิ่มและไม่ต้องใช้อินเทอร์เน็ต)
- แตก ZIP ไว้ที่ root ของโปรเจกต์ ให้มีโฟลเดอร์ `tests/`
- เปิด API server และเชื่อมต่อฐานข้อมูลสำหรับทดสอบที่มี seed อย่างน้อย 2 ประเทศ และมีอย่างน้อย 1 ประเทศที่มีเมือง
- รัน `node tests/test-runner.mjs 68130500068` หรือระบุ port เช่น `node tests/test-runner.mjs 68130500068 3001`
- ผลลัพธ์อยู่ที่ `tests/test-report-<studentId>.json` (สร้างใหม่เมื่อรัน)
- ผู้สอนสามารถรัน `node tests/batch-grade.mjs http://localhost:3000` โดยใช้ `student.csv` ที่ root (คอลัมน์แรกเป็น ID คอลัมน์ที่สองเป็นชื่อ มี header; คอลัมน์อื่นไม่ใช้) และ API ต้องรองรับ endpoint ของทุก ID ในไฟล์
- Batch ใช้ test suite เดียวกับรายบุคคล และส่งออก `grade-summary.csv` กับ `grade-summary.md`

## คะแนน

| Endpoint | อัตโนมัติ | ตรวจโดยผู้สอน | รวม |
|---|---:|---:|---:|
| GET List | 20 | 0 | 20 |
| GET Detail | 20 | 0 | 20 |
| POST | 22 | 3 | 25 |
| PUT | 20 | 0 | 20 |
| DELETE | 13 | 2 | 15 |
| รวม | 95 | 5 | 100 |

คะแนนอัตโนมัติเป็นคะแนนที่ได้จริงจาก 95 คะแนน; `finalScore` เป็น null จนกว่าผู้สอนประเมินส่วน manual. ไม่ถือว่าคะแนนที่รอตรวจเป็นคะแนนที่ได้หรือคะแนนที่ตกโดยอัตโนมัติ

### ตรวจด้วยผู้สอน

- 3 คะแนน: Centralized Exception Handler ใช้งานร่วมกันได้ ไม่สร้าง error response ซ้ำในทุก controller และจัดการ Prisma errors ที่เกี่ยวข้อง
- 2 คะแนน: ทดสอบ unexpected exception ด้วย fault injection หรือ controlled database failure ในสภาพแวดล้อมทดสอบ ต้องตอบ 500, `INTERNAL_SERVER_ERROR`, message ที่ปลอดภัย ไม่มีข้อมูลภายในหรือ timestamp
- ตรวจโค้ดประกอบเพื่อยืนยันว่า pagination/filtering ใช้ Prisma ในฐานข้อมูล, relations ใช้ `include` หรือ nested `select`, ไม่เพิ่ม UNIQUE constraint และไม่เปลี่ยน Referential Actions; HTTP tests เพียงอย่างเดียวไม่สามารถยืนยัน implementation เหล่านี้หรือความถูกต้องของ seed จากแหล่งข้อมูลอิสระได้

## ข้อควรระวัง

**ใช้ฐานข้อมูลทดสอบที่สามารถ reset ได้เท่านั้น** เพราะชุดทดสอบส่ง POST, PUT และ DELETE จริง รวมถึงพยายามลบประเทศ seed ที่มีเมืองเพื่อทดสอบ 409 หาก API ผิดพลาดอาจลบ seed ได้ ควร reset ก่อนทดสอบนักศึกษาแต่ละราย ไม่ควรใช้ production หรือฐานข้อมูลที่มีข้อมูลสำคัญ และไม่ควรรันหลายชุดพร้อมกันกับ DB เดียวกัน

ชุดทดสอบสร้างชื่อประเทศเฉพาะรอบและสุ่ม code สามตัวที่ยังไม่พบในข้อมูลที่อ่านได้ แล้วพยายาม cleanup เฉพาะข้อมูลชื่อที่สร้างเองหลังทดสอบ หาก API ผิดพลาดหรือเชื่อมต่อไม่ได้ อาจ cleanup ไม่สำเร็จ ตรวจ warnings และ reset DB

ใช้ข้อกำหนด DTO แบบ strict ตามโจทย์: ไม่มี timestamp, ไม่ส่งฟิลด์เกิน, ตัวเลขเป็น JSON number, ID เป็น number, PUT ต้องส่งทุกฟิลด์, head_of_state อนุญาต null, ข้อผิดพลาดเป็น error envelope ตามโจทย์ (ตรวจ code และ message ไม่ว่าง โดยไม่บังคับข้อความภาษาอังกฤษตรงทุกตัวอักษร)

กรณี search ยอมรับผลแบบ case-sensitive หรือ case-insensitive ตาม collation. ผลทดสอบเทียบกับ snapshot จาก API และตรวจ consistency ของ relations ไม่ใช้ข้อมูลฐานข้อมูลโดยตรง จึงอาจตรวจไม่พบ API ที่คืนข้อมูลผิดอย่างสอดคล้องกันทั้ง list และ detail. กรณีที่ endpoint พื้นฐานผิดพลาดอาจกระทบ test ที่ต้องใช้ fixture หรือ snapshot ต่อเนื่อง

ข้อกำหนดเพิ่มเติมในการทดสอบ: malformed JSON ต้องตอบ 400 ตามรูปแบบ error มาตรฐาน; หากข้อสอบจริงกำหนดต่างออกไปให้ปรับ test ตามนั้น

## รุ่นปรับปรุง: แยกความผิดพลาดจากการเตรียมข้อมูล

- scan ใช้ limit=10 และทดสอบการรองรับ limit=100 แยกต่างหาก (1 คะแนนจาก custom pagination เดิม)
- การเตรียมข้อมูลและทดสอบ logic อนุญาต timestamp ชั่วคราวเพื่อไม่ให้เกิดความผิดพลาดต่อเนื่อง แต่ test ของ Summary DTO, Detail DTO, POST และ PUT ยังตรวจ success envelope แบบ strict ตามโจทย์
- Error envelope, error codes, HTTP status และคะแนนรวมยังคงตามโจทย์เดิม ไม่รองรับ VALIDATION_FAILED แบบทางเลือก
