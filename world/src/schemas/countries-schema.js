import { z } from 'zod'; // ใช้ Zod ตรวจข้อมูลก่อนเข้า Service
import { text, capitalText, positiveQueryInteger, paginationFields, booleanQuery, idParamsSchema } from './common-schema.js'; // ใช้กฎเดิมร่วมกัน

export { idParamsSchema }; // ให้ Route ใช้ตรวจ :id ได้จากไฟล์นี้

export const countriesQuerySchema = z.strictObject({ // รับเฉพาะ query ที่กำหนด
    ...paginationFields, // page=1, limit=10 และ limit สูงสุด 100
    search: text(100).optional(), // ค้นหาชื่อหรือรหัสประเทศ แม้มีเพียง 1 ตัวอักษร
    continent: text(50).optional(), // กรองทวีป
    minPopulation: positiveQueryInteger(Number.MAX_SAFE_INTEGER, 0).optional(), // จำนวนประชากรขั้นต่ำ รวม 0
    maxPopulation: positiveQueryInteger(Number.MAX_SAFE_INTEGER, 0).optional(), // จำนวนประชากรสูงสุด รวม 0
    hasCities: booleanQuery.optional(), // แปลง 'true'/'false' เป็น Boolean
}).refine( // ตรวจเงื่อนไขที่ต้องใช้สองฟิลด์ร่วมกัน
    q => q.minPopulation === undefined || q.maxPopulation === undefined || q.minPopulation <= q.maxPopulation, // ถ้ามีทั้งคู่ ค่าต่ำสุดต้องไม่เกินค่าสูงสุด
    { message: 'minPopulation must not exceed maxPopulation' }, // ข้อความเมื่อช่วงประชากรไม่ถูกต้อง
);

export const countryBodySchema = z.strictObject({ // POST และ PUT ใช้กฎเดียวกัน ทุกฟิลด์ต้องมี
    country_code: capitalText, // ตัวอักษรอังกฤษพิมพ์ใหญ่ 3 ตัว
    name: text(100), // ชื่อไม่ว่าง และไม่เกินขนาดคอลัมน์
    continent: z.string().trim().pipe(z.enum(['Asia', 'Europe', 'Africa', 'North America', 'South America', 'Oceania', 'Antarctica'])), // เลือกทวีปที่กำหนด
    region: text(100), // ภูมิภาคไม่ว่าง
    surface_area: z.number().positive().max(9999999999.99).multipleOf(0.01), // Decimal(12,2) พื้นที่มากกว่า 0 และไม่เกิน 2 ทศนิยม
    population: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER), // รับ JSON number จำนวนเต็มไม่ติดลบที่ JS เก็บได้แม่นยำ
    head_of_state: text(100).nullable(), // ต้องส่งฟิลด์นี้ แต่อนุญาต null
});
