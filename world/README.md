# เฉลย Countries API — สรุปอ่านสอบ (100 คะแนน)

โจทย์: สร้าง REST API ประเทศด้วย Express 5 + Prisma + Zod ให้แบ่งหน้า กรองข้อมูล ดึง Relation ประเทศ–เมือง ตรวจ Input และจัดการ Error ส่วนกลาง **ไม่มีข้อ 2.1 / student-info**

Base URL: `/api/68123456789/countries` (เปลี่ยน ID ผ่านคำสั่งรันได้)

## 1. จำโครงสร้างนี้ก่อน

| ไฟล์เดิม | ทำหน้าที่อะไร |
|---|---|
| `src/app-for-6812346789.js` | เปิด server, อ่าน JSON, mount Router และ Error Handler |
| `src/routes/sample-route.js` | รับ request → validate → เรียก Service → ส่ง response |
| `src/schemas/countries-schema.js` | กฎตรวจ query, body ของ POST/PUT |
| `src/schemas/common-schema.js` | กฎใช้ซ้ำ เช่น ID, ตัวเลข, pagination, boolean |
| `src/middlewares/validate.js` | ใช้ Zod `safeParse()`; เก็บค่าที่ผ่านใน `res.locals.input` |
| `src/services/countries-service.js` | Prisma Query และ Business Logic |
| `src/mapper/country-dto.js` | แปลง snake_case เป็น camelCase และเลือกฟิลด์ |
| `src/routes/api-response.js` | สร้าง Success Response และ Pagination |
| `src/middlewares/error-handler.js` | สร้าง AppError และจัดการ Error ส่วนกลาง |
| `src/configs/prisma-client.js` | เชื่อม MySQL ผ่าน Prisma MariaDB Adapter |
| `prisma/schema.prisma` | ประเทศ 1 : N เมือง, `cities.country_id` เป็น FK |

จำลำดับ: **Request → validate → Route → Service → Prisma → DTO → Response**
ถ้าเกิด Error → `errorHandler` ตอบ status + error JSON

## 2. GET List — แบ่งหน้าและกรอง (20 คะแนน)

**Endpoint:** `GET /countries?page=1&limit=10&continent=Asia&hasCities=true`

**เงื่อนไข:** page เริ่ม 1, limit 1–100 (default 10), search ไม่ว่าง, ประชากรเป็นจำนวนเต็ม ≥ 0 และ min ≤ max, hasCities รับ true/false เท่านั้น

**สิ่งที่ทำ:**

1. `countriesQuerySchema` ตรวจ Query และแปลงเป็น number/boolean
2. `getAllObjects(query)` สร้าง `where` แล้วใช้ `findMany()` + `count()` ใน `$transaction` โดยใช้ where เดียวกัน
3. `mapper.maps(countries, 'summary')` ส่งเฉพาะ `id, countryCode, name, continent, population`
4. `apiResponse()` คำนวณ pagination และตอบ 200; ไม่พบข้อมูลตอบ `data: []`

| เงื่อนไข | Prisma |
|---|---|
| search | `OR: [{name:{contains: search}}, {country_code:{contains: search}}]` |
| continent | `where.continent = continent` |
| minPopulation / maxPopulation | `gte` / `lte` (รวมค่าขอบ) |
| hasCities=true / false | `cities: {some:{}}` / `cities: {none:{}}` |
| แบ่งหน้า | `skip: (page-1)*limit`, `take: limit` |
| เรียงลำดับ | `orderBy: {id:'asc'}` |

จำ: `OR` ใช้ค้นชื่อหรือรหัส; เงื่อนไขคนละฟิลด์ใน `where` คือ AND. ห้ามแบ่งหน้าด้วย JavaScript หลังดึงทั้งหมด

```js
const skip = (page - 1) * limit;
const totalPages = Math.ceil(totalItems / limit);
const hasNextPage = page < totalPages;
const hasPrevPage = page > 1;
```

ไฟล์ที่เกี่ยวข้อง: `schemas/countries-schema.js` → `routes/sample-route.js` → `services/countries-service.js` → `mapper/country-dto.js` → `routes/api-response.js` (ทั้งหมดอยู่ใน `src/`)

## 3. GET Detail — Relation (20 คะแนน)

**Endpoint:** `GET /countries/:id`

**เงื่อนไข:** ID เป็นจำนวนเต็มบวก; ไม่ถูกต้อง 400, ไม่พบ 404, พบ 200

**สิ่งที่ทำ:** `idParamsSchema` แปลง ID เป็น Number → `getObject(id)` ใช้ `findUnique({where:{id}, include:{cities:{orderBy:{id:'asc'}}}})` → `mapper.map(country,'full')`

Detail DTO = Summary + `region`, `surfaceArea`, `headOfState`, `cities`. เมืองมี `id, name, district, population, isCapital`; ไม่มีเมืองคืน `[]`

ไฟล์ที่เกี่ยวข้อง: `schemas/common-schema.js`, `routes/sample-route.js`, `services/countries-service.js`, `mapper/country-dto.js`

## 4. POST — เพิ่มประเทศ (25 คะแนน)

**Endpoint:** `POST /countries`

**เงื่อนไข:** Body ต้องครบ 7 ฟิลด์, ไม่รับฟิลด์เกิน, รหัส 3 ตัวพิมพ์ใหญ่, ชื่อ/region ไม่ว่าง, continent ตาม enum, surface_area > 0, population เป็นจำนวนเต็ม ≥ 0, head_of_state เป็นข้อความไม่ว่างหรือ null

```json
{
  "country_code": "ISL",
  "name": "Iceland",
  "continent": "Europe",
  "region": "Nordic Countries",
  "surface_area": 103000,
  "population": 372000,
  "head_of_state": null
}
```

**สิ่งที่ทำ:** `countryBodySchema` ตรวจ body → `createObject(data)` เรียก `checkDuplicate(data)` ใช้ `findFirst` กับ OR ของ code/name → ถ้าซ้ำ throw 409 → ไม่ซ้ำใช้ `prisma.countries.create()` → ส่ง 201 พร้อม Mutation DTO (Detail ที่ไม่มี cities)

จำ: ตารางไม่มี UNIQUE ที่ code/name จึงต้องตรวจด้วย Service ไม่ใช่รอ Prisma P2002

ไฟล์ที่เกี่ยวข้อง: `schemas/countries-schema.js`, `routes/sample-route.js`, `services/countries-service.js`, `mapper/country-dto.js`, `middlewares/error-handler.js`

## 5. PUT — แก้ไขประเทศ (20 คะแนน)

**Endpoint:** `PUT /countries/:id`

**เงื่อนไข:** ต้องส่งครบทุกฟิลด์เหมือน POST; ID ผิดหรือ body ผิด 400, ไม่พบ 404, ซ้ำกับประเทศอื่น 409, สำเร็จ 200

**สิ่งที่ทำ:** `updateObject(id,data)` → `requireCountry(id)` → `checkDuplicate(data,id)` → `prisma.countries.update({where:{id},data:...})` → Mutation DTO

```js
const where = { OR: [{ country_code: data.country_code }, { name: data.name }] };
where.NOT = { id }; // ยกเว้นประเทศตัวเอง จึงแก้ population โดยใช้ชื่อเดิมได้
```

ไฟล์ที่เกี่ยวข้อง: `schemas/common-schema.js`, `schemas/countries-schema.js`, `routes/sample-route.js`, `services/countries-service.js`, `mapper/country-dto.js`

## 6. DELETE — ลบประเทศ (15 คะแนน)

**Endpoint:** `DELETE /countries/:id`

**เงื่อนไข:** ID ผิด 400, ไม่พบ 404, ยังมีเมือง 409, ลบสำเร็จ 204 (ไม่มี response body)

**สิ่งที่ทำ:** `removeObject(id)` → `requireCountry(id)` → `prisma.cities.count({where:{country_id:id}})` → ถ้ามีเมือง throw 409 → ถ้าไม่มี `prisma.countries.delete({where:{id}})` → Route ใช้ `res.status(204).end()`

ไฟล์ที่เกี่ยวข้อง: `schemas/common-schema.js`, `routes/sample-route.js`, `services/countries-service.js`, `middlewares/error-handler.js`

## 7. Validation และ Exception Handler (ใช้ร่วมกันทุกข้อ)

- `validate(locations)` สร้าง Zod schema จาก `{query:...}`, `{params:...}` หรือ `{body:...}`; ใช้ `safeParse`; ไม่ผ่านส่ง `next(new AppError(...))`; ผ่านเก็บใน `res.locals.input`
- `AppError(statusCode,errorCode,message)` เก็บรายละเอียดข้อผิดพลาดที่ต้องส่งกลับ
- `errorHandler(err,req,res,next)` จับ error ที่เดียว; Express 5 ส่ง error จาก async route มาเอง; วาง `app.use(errorHandler)` หลัง routes
- `requireJson()` เป็น helper เดิม ไม่ต้องเรียกในโจทย์นี้

| Status | Code | สถานการณ์ |
|---|---|---|
| 400 | `VALIDATION_ERROR` | input ผิด / JSON ผิดรูปแบบ |
| 404 | `RESOURCE_NOT_FOUND` | ไม่พบ ID / Prisma P2025 |
| 409 | `DUPLICATE_RESOURCE` | ชื่อหรือรหัสซ้ำ / P2002 |
| 409 | `RELATED_RESOURCE_EXISTS` | มีเมือง / P2003 |
| 500 | `INTERNAL_SERVER_ERROR` | ข้อผิดพลาดที่ไม่คาดคิด |

```json
{"success":false,"error":{"code":"VALIDATION_ERROR","message":"ข้อความอธิบาย"}}
```

ห้ามส่ง timestamp, stack trace, SQL หรือรายละเอียดภายในออกมา

## 8. DTO กับจุดที่มักผิดในห้องสอบ

- `toSummaryDTO()` เลือก 5 ฟิลด์; `toDetailDTO()` เพิ่มรายละเอียดและ cities เฉพาะเมื่อ include; `map()` แปลงหนึ่งรายการ; `maps()` แปลง array
- Prisma `countries.id` เป็น Int → Number; `population` เป็น BigInt → ตอนเขียนใช้ `BigInt()` ตอนส่ง JSON ใช้ `Number()`; `surface_area` เป็น Decimal → `Number()`
- `head_of_state` nullable แต่ population ไม่ nullable ตาม Prisma Schema นี้; ไม่ต้องแปลง null เป็น 0
- ห้ามใช้ `if (hasCities)` เพราะ false เป็น filter ที่ถูกต้อง; Zod แปลงเป็น Boolean แล้ว ไม่เทียบกับ string `'true'`
- `totalPages` ต้องหารด้วย `limit` ไม่ใช่ `size`; `hasNextPage` ใช้ `<` ไม่ใช่ `>=`
- Validation จำกัดตัวเลขให้อยู่ในช่วง JavaScript safe integer และพื้นที่ไม่เกิน Decimal(12,2) ที่ฐานข้อมูลรับได้
- การตรวจ duplicate ก่อน create/update เหมาะกับโจทย์ แต่ไม่ได้รับประกันความไม่ซ้ำเมื่อเขียนพร้อมกันหลาย request (race condition)

## 9. วิธีรันและทดสอบ

ใช้ Node.js 22.18+ หรือ 24 LTS เนื่องจาก Prisma Client เดิมเป็น TypeScript และโปรเจกต์ใช้ Prisma 7 (ต่างจาก Test Runner ที่ใช้ Node 18+ ได้)

1. แตก ZIP แล้วเข้าโฟลเดอร์ `final-exam-test1` ติดตั้ง dependency หากยังไม่มี: `npm ci`
2. ใช้ฐานข้อมูลทดสอบ MySQL `world_db` ที่มีตารางและ seed ตาม schema เดิม อย่างน้อย 2 ประเทศ และอย่างน้อย 1 ประเทศมีเมือง; ZIP นี้ไม่มี SQL seed ให้มา
3. ตั้งค่า `.env` ให้ตรงกับฐานข้อมูลของคุณ (ไฟล์ในเฉลยใช้ค่าตัวอย่าง local ของ docker-compose เดิม ไม่ใช้ข้อมูลเชื่อมต่อจากไฟล์ต้นฉบับ)
4. หากต้อง generate client ใหม่: `npx prisma generate --config prisma7.config.ts` (คง generated client เดิมไว้ใน ZIP)
5. เปิด server: `node src/app-for-6812346789.js 68130500068` (หรือใส่ ID ของตนเอง)
6. เปิด terminal อีกหน้ารัน `node tests/test-runner.mjs 68130500068` (ต้องใช้ ID เดียวกัน)

ผลเต็ม: GET List 20 + GET Detail 20 + POST 25 + PUT 20 + DELETE 15 = 100 คะแนน (ทดสอบ HTTP 95 + ตรวจโค้ด/500 โดยผู้สอน 5)

**ระวัง:** Test Runner ส่ง POST/PUT/DELETE จริง ใช้ DB ทดสอบที่ reset ได้เท่านั้น; ไม่ต้องรัน batch หากตรวจรายบุคคล

## 10. ขอบเขตของเฉลย

คงชื่อไฟล์และโครงสร้างเดิม ไม่เพิ่ม controller/repository หรือ package ใหม่; แก้ไฟล์ README เดิมแทนการสร้างหลายไฟล์; คง test suite ที่มากับ ZIP เดิม (รุ่นที่ทดสอบ limit 100) และ Prisma Schema เดิม; sample schema/mapper ที่ไม่ใช่ Countries ยังอยู่แต่ไม่ถูกเรียกจาก Router นี้

ตรวจ syntax ได้ในสภาพแวดล้อมจัดทำเฉลย แต่ยังไม่ได้รัน integration test กับ Prisma/MySQL จริง เนื่องจากไม่มี dependency ที่ติดตั้งไว้และไม่มีฐานข้อมูล seed ในสภาพแวดล้อมนี้
