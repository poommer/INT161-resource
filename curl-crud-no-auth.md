# cURL CRUD API Testing Guide (No Authentication)

คู่มือทดสอบ REST API ด้วย `cURL` สำหรับระบบ Node.js + Express โดยไม่ใช้ Authentication และไม่ต้องใช้ Postman

## กำหนดค่าตัวอย่าง

สมมติว่า Backend ทำงานที่:

```text
http://localhost:3000
```

และมี API สำหรับจัดการผู้ใช้ (Users):

```text
/api/users
```

> ปรับ URL, ชื่อฟิลด์ และรูปแบบ Request Body ให้ตรงกับ API จริงของโปรเจกต์

---

## 1. CREATE — เพิ่มข้อมูล (POST)

สร้างผู้ใช้ใหม่:

```bash
curl -i -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John",
    "email": "john@example.com",
    "age": 20
  }'
```

- `-X POST` กำหนด HTTP Method เป็น POST
- `-H` กำหนด Request Header
- `Content-Type: application/json` ระบุว่าส่งข้อมูลแบบ JSON
- `-d` ระบุ Request Body
- `-i` แสดง Response Headers พร้อม Response Body

ผลลัพธ์ที่คาดหวัง: `201 Created` (ขึ้นอยู่กับการออกแบบ API)

---

## 2. READ — อ่านข้อมูล (GET)

### 2.1 อ่านข้อมูลทั้งหมด

```bash
curl -i http://localhost:3000/api/users
```

### 2.2 อ่านข้อมูลตาม ID

```bash
curl -i http://localhost:3000/api/users/1
```

ผลลัพธ์ที่คาดหวัง: `200 OK` เมื่อพบข้อมูล

---

## 3. UPDATE — แก้ไขข้อมูล

### 3.1 PUT — แก้ไขข้อมูลทั้งชุด

```bash
curl -i -X PUT http://localhost:3000/api/users/1 \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Jane",
    "email": "jane@example.com",
    "age": 22
  }'
```

โดยทั่วไป `PUT` ใช้แทนข้อมูลของ Resource ทั้งชุด แต่รายละเอียดขึ้นอยู่กับการ implement ของ API

### 3.2 PATCH — แก้ไขเฉพาะบางฟิลด์

```bash
curl -i -X PATCH http://localhost:3000/api/users/1 \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Jane"
  }'
```

โดยทั่วไป `PATCH` ใช้แก้ไขเฉพาะฟิลด์ที่ส่งมา

---

## 4. DELETE — ลบข้อมูล (DELETE)

ลบผู้ใช้ที่มี ID เท่ากับ 1:

```bash
curl -i -X DELETE http://localhost:3000/api/users/1
```

ผลลัพธ์ที่คาดหวังอาจเป็น `200 OK` หรือ `204 No Content` ขึ้นอยู่กับการออกแบบ API

---

## 5. Query Parameters

ตัวอย่างการค้นหาและกรองข้อมูลด้วย Query Parameters:

```bash
curl -i "http://localhost:3000/api/users?search=john&page=1&limit=10"
```

ตัวอย่างการเรียงลำดับ:

```bash
curl -i "http://localhost:3000/api/users?sortBy=name&order=asc"
```

> ชื่อ Query Parameters ต้องตรงกับที่ Backend รองรับ ตัวอย่างข้างต้นเป็นเพียงรูปแบบสมมติ

---

## 6. ตรวจสอบ HTTP Status Code

### แสดงเฉพาะ Status Code

```bash
curl -s -o /dev/null -w "HTTP Status: %{http_code}\n" \
  http://localhost:3000/api/users
```

### แสดงรายละเอียด Request และ Response

```bash
curl -v http://localhost:3000/api/users
```

### แสดง Response Headers และ Body

```bash
curl -i http://localhost:3000/api/users
```

---

## 7. HTTP Status Code ที่ควรรู้

| Status Code | ความหมาย | ตัวอย่างการใช้งาน |
|---|---|---|
| `200 OK` | สำเร็จ | อ่านหรือแก้ไขข้อมูลสำเร็จ |
| `201 Created` | สร้างข้อมูลสำเร็จ | POST เพิ่มข้อมูล |
| `204 No Content` | สำเร็จโดยไม่มี Response Body | DELETE สำเร็จ |
| `400 Bad Request` | Request ไม่ถูกต้อง | ข้อมูลที่ส่งมาไม่ผ่าน Validation |
| `404 Not Found` | ไม่พบข้อมูลหรือ Endpoint | ไม่พบ User ID |
| `422 Unprocessable Entity` | ข้อมูลไม่ผ่านเงื่อนไขที่กำหนด | Validation Error (หาก API ใช้สถานะนี้) |
| `500 Internal Server Error` | Server เกิดข้อผิดพลาด | เกิดข้อผิดพลาดภายใน Backend |

---

## 8. สรุป CRUD

| CRUD | HTTP Method | Endpoint | หน้าที่ |
|---|---|---|---|
| Create | `POST` | `/api/users` | เพิ่มผู้ใช้ |
| Read All | `GET` | `/api/users` | อ่านผู้ใช้ทั้งหมด |
| Read One | `GET` | `/api/users/:id` | อ่านผู้ใช้ตาม ID |
| Update | `PUT` | `/api/users/:id` | แก้ไขข้อมูลทั้งชุด |
| Update Partial | `PATCH` | `/api/users/:id` | แก้ไขบางฟิลด์ |
| Delete | `DELETE` | `/api/users/:id` | ลบผู้ใช้ |

## หมายเหตุ

- คู่มือนี้ไม่มี Authentication จึงไม่ต้องส่ง `Authorization` Header หรือ JWT Token
- ต้องเปิด Backend ก่อนทดสอบ API
- ตรวจสอบ Port และ Base URL ให้ถูกต้อง
- ตรวจสอบว่า Express รองรับ JSON Request Body เช่น ใช้ `app.use(express.json())`
- ตัวอย่างนี้ใช้ `/api/users` และฟิลด์ `name`, `email`, `age` เท่านั้น ให้เปลี่ยนตามโครงสร้าง API จริง
