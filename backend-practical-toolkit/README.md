# Backend Practical Exam Toolkit

ชุด Code Snippets สำหรับ **Node.js + Express + Prisma Client** เน้นนำไปปรับใช้กับ Project Template ในการสอบภาคปฏิบัติ

## โครงสร้างไฟล์

```text
backend-practical-toolkit/
├── 01-prisma/
│   ├── crud.js
│   ├── search.js
│   ├── filter.js
│   └── pagination.js
├── 02-validation/
│   └── validation.js
├── 03-error-handling/
│   ├── error-handler.js
│   └── prisma-errors.js
└── 04-relations/
    ├── relations.js
    └── relations.schema.prisma
```

## ก่อนนำไปใช้

1. ตัวอย่างใช้ **ES Modules** (`import` / `export`) หากโปรเจกต์ใช้ ES Modules ให้มี `"type": "module"` ใน `package.json` หรือใช้ไฟล์ `.mjs` ตามการตั้งค่าของโปรเจกต์
2. ต้องติดตั้งและ Generate Prisma Client ใน Project Template ไว้แล้ว
3. ใช้ Prisma Client instance เดียวของโปรเจกต์ เช่น `prisma` ที่ส่งเข้าฟังก์ชัน ไม่สร้าง `new PrismaClient()` ซ้ำในทุกไฟล์
4. เปลี่ยนชื่อ Model Delegate และ Field ให้ตรงกับ `schema.prisma` จริง เช่น `prisma.user`, `prisma.country` หรือ `prisma.countries`
5. ถ้าชื่อโมเดลใน Schema เป็น `countries` ตัว delegate ที่สร้างอาจเป็น `prisma.countries` ไม่ใช่ `prisma.country`
6. ตัวอย่าง `filter.js` สมมติว่ามี `Country.population`, `Country.continent` และ relation `Country.cities`
7. ตัวอย่าง `relations.schema.prisma` เป็นเฉพาะ Model definitions ให้นำไปรวมกับ generator/datasource ของโปรเจกต์ ไม่ใช่แทนที่ schema เดิมทั้งไฟล์

## ตัวอย่างประกอบ Search + Filter + Pagination

```js
import { buildSearchWhere, combineWhere } from "./01-prisma/search.js";
import { buildCountryFilters } from "./01-prisma/filter.js";
import { paginate } from "./01-prisma/pagination.js";
import { prisma } from "./lib/prisma.js";

const where = combineWhere(
  buildSearchWhere(req.query.search, ["name", "countryCode"]),
  buildCountryFilters(req.query)
);

const result = await paginate({
  prisma,
  model: prisma.country,
  query: req.query,
  where,
  allowedSortFields: ["id", "name", "population"],
  defaultSortField: "id",
});

res.json(result);
```

หาก Schema ใช้ชื่อ `country_code` ให้แก้ `countryCode` เป็น `country_code` ตามชื่อ Prisma field จริง (ไม่จำเป็นต้องเป็นชื่อ Column ในฐานข้อมูล หากใช้ `@map`)

## ตัวอย่างใช้ CRUD Service

```js
import { createCrudService } from "./01-prisma/crud.js";
import { prisma } from "./lib/prisma.js";

const userService = createCrudService(prisma.user);

const users = await userService.findAll({ orderBy: { id: "asc" } });
const user = await userService.findById(1);
const created = await userService.create({ name: "Poom", email: "poom@example.com" });
const updated = await userService.update(1, { name: "New name" });
const deleted = await userService.remove(1);
```

`findById()` คืน `null` เมื่อไม่พบข้อมูล ส่วน `update()` และ `remove()` จะส่ง Prisma error เมื่อไม่พบ Record

## ตัวอย่าง Express middleware order

```js
import express from "express";
import { notFoundHandler, errorHandler } from "./03-error-handling/error-handler.js";
import { prismaErrorHandler } from "./03-error-handling/prisma-errors.js";
import { Prisma } from "@prisma/client"; // ปรับ path ให้ตรงกับ generated client ของโปรเจกต์

const app = express();
app.use(express.json());
app.use("/api", apiRouter);
app.use(notFoundHandler);
app.use(prismaErrorHandler(Prisma));
app.use(errorHandler);
```

- วาง Routes ก่อน Error Middleware
- วาง `notFoundHandler` หลัง Routes
- วาง Prisma Error Handler และ Global Error Handler ไว้ท้ายสุด
- ถ้าใช้ Prisma 7 และกำหนด custom generator output ให้ import `Prisma` จาก generated client path ของโปรเจกต์ ไม่ใช่ `@prisma/client` โดยอัตโนมัติ

## จุดที่ต้องจำ

- `OR` หลาย Fields ต้องแยกเป็น Object คนละตัวใน Array
- หลายเงื่อนไขระดับบนสุดใน `where` จะ AND กันโดยปริยาย
- `some`, `none`, `every` ใช้กับ List Relation
- `include` ใช้ดึง Relation; `where` ใช้กรอง Relation
- `skip = (page - 1) * limit`; `take = limit`
- ใช้ `where` ชุดเดียวกันใน `findMany()` และ `count()`
- จำกัด `limit` และใช้ Allowlist กับ `sortBy`
- อย่าใช้ `req.body` ทั้งก้อนกับ Prisma โดยไม่ Validate/เลือก Field ที่อนุญาต
- `mode: "insensitive"` ขึ้นกับ Database Provider; ไม่ควรใส่ในตัวอย่าง MySQL โดยไม่ตรวจสอบ

## ข้อจำกัดของตัวอย่าง

- โค้ดเป็น Template ที่ผ่านการตรวจ Syntax แต่ไม่ได้รันกับ Database/Schema ของข้อสอบ เพราะยังไม่มี Project Template และ `schema.prisma` จริง
- ต้องปรับ Model, Field, Relation และ import path ให้ตรงกับโปรเจกต์ที่จะใช้
- ตัวอย่าง Validation ใช้ User fields (`name`, `email`, `age`) เป็นตัวอย่าง ให้เปลี่ยนตามโจทย์
- Error code mapping ครอบคลุมรหัสที่พบบ่อย ไม่ใช่รหัส Prisma ทุกประเภท
