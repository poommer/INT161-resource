// src/schemas/common-schema.js
import {z} from 'zod';

const MAX_BIGINT = 9_223_372_036_854_775_807n;

export const idSchema = z.union([
    // สำหรับ params/query หรือ body ที่ส่ง string
    z.string()
        .max(19)
        .regex(/^[1-9]\d*$/),
    // สำหรับ body ที่ส่ง number
    z.number()
        .int()
        .positive()
        .max(Number.MAX_SAFE_INTEGER),
])
    .transform(value => BigInt(value))
    .refine(
        value => value <= MAX_BIGINT,
        'ID exceeds BIGINT range',
    );

// countries.id เป็น INT ไม่ใช่ BIGINT จึงใช้กฎ path แยกจากตัวอย่างสินค้าเดิม
export const idParamsSchema = z.strictObject({ // ตรวจ path parameter
    id: z.string() // Express ส่ง params เป็นข้อความ
        .regex(/^[1-9]\d*$/, 'ID must be a positive integer') // ไม่รับ 0, -1, 1.5 หรือ 1abc
        .transform(Number) // แปลงข้อความเป็นตัวเลข
        .pipe(z.number().int().positive().max(2_147_483_647)), // จำกัดตาม signed INT ของ MySQL
});

export const text = (max, min = 1) =>
    z.string().trim().min(min).max(max); // ตัดช่องว่างแล้วตรวจความยาว

export const capitalText = z.string().trim() // ตัดช่องว่างก่อนตรวจ
    .regex(/^[A-Z]{3}$/); // ต้องเป็นตัวอักษรพิมพ์ใหญ่ 3 ตัว

// Decimal(10,2): สูงสุด 99999999.99
// ตัวอย่างนี้กำหนดให้ราคาไม่ติดลบ
export const priceSchema = z.string()
    .max(11)
    .regex(
        /^(0|[1-9]\d{0,7})(\.\d{1,2})?$/,
        'Price must be 0–99999999.99 with at most 2 decimal places',
    ).transform(Number);

export const dateSchema = z.iso.date()
    .refine(value => Number(value.slice(0, 4)) >= 2000 &&
        Number(value.slice(0, 4)) <= (new Date().getFullYear()), {
        message: `Year must be between 2000 and ${new Date().getFullYear()}`,
    })
    .transform(value => new Date(`${value}T00:00:00.000Z`));

export const positiveQueryInteger = (max, min = 1) => // สร้างกฎตรวจจำนวนเต็มจาก query
    z.string() // query เป็น string ไม่ใช่ number
        .regex(/^(0|[1-9]\d*)$/, 'must be an integer') // รับเฉพาะเลขจำนวนเต็มไม่ติดลบ
        .transform(Number) // แปลงเป็น Number
        .pipe(z.number().int().max(max).min(min)); // ตรวจช่วงที่อนุญาต

export const paginationFields = { // กฎแบ่งหน้าร่วมกัน
    page: positiveQueryInteger(Math.floor(Number.MAX_SAFE_INTEGER / 100)).default(1), // ให้ skip คูณ limit ได้อย่างแม่นยำ
    limit: positiveQueryInteger(100, 1).default(10), // รับจำนวน 1–100 ต่อหน้า
};

export const booleanQuery = z.enum(['true', 'false']) // รับเฉพาะสองค่านี้
    .transform(value => value === 'true'); // แปลงเป็น true หรือ false จริง

export const nonEmptyPatch = schema =>
    schema.partial().refine(
        data => Object.values(data).some(value => value !== undefined),
        {message: 'At least one field is required'},
    );