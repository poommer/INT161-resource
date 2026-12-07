import { z } from 'zod'; // ใช้ Zod รวม schema ตามตำแหน่ง input
import { AppError } from './error-handler.js'; // ส่ง validation error ไป handler ส่วนกลาง

export function validate(locations) { // รับ schema เช่น { query: countriesQuerySchema }
    const schema = z.object(locations); // สร้าง schema ของเฉพาะตำแหน่งที่ต้องตรวจ
    return (req, res, next) => { // คืน middleware ให้ Express
        const result = schema.safeParse({ body: req.body, params: req.params, query: req.query }); // ตรวจข้อมูลและแปลงชนิดตาม schema
        if (!result.success) { // เมื่อมี input ไม่ถูกต้อง
            const issue = result.error.issues[0]; // เลือก error แรกเพื่อให้ข้อความสั้น
            return next(new AppError(400, 'VALIDATION_ERROR', `${issue.path.join('.')}: ${issue.message}`)); // ส่งให้ errorHandler ตอบ 400
        }
        res.locals.input = result.data; // เก็บค่าที่ตรวจแล้ว ไม่แก้ req.query ที่เป็น getter ใน Express 5
        next(); // ผ่าน validation แล้วจึงเข้า Route
    };
}

export function requireJson(req, res, next) { // helper เดิมสำหรับ route ที่ต้องการ Content-Type JSON (โจทย์นี้ไม่ได้เรียก)
    if (!req.is('application/json')) return next(new AppError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Content-Type must be application/json')); // ปฏิเสธ media type อื่น
    next(); // ให้ทำงานต่อเมื่อเป็น JSON
}
