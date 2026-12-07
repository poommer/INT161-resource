import express from 'express'; // สร้าง HTTP server ด้วย Express
import countriesRoute from './routes/sample-route.js'; // Router เดิมของโปรเจกต์
import { AppError, errorHandler } from './middlewares/error-handler.js'; // จัดการ error ส่วนกลาง

const STUDENT_ID = process.argv[2] || '68123456789'; // ใช้ ID จากคำสั่งรัน หรือค่าเดิมที่ Test Runner ใช้
const BASE_URL = `/api/${STUDENT_ID}`; // สร้าง prefix จาก ID เดียวกัน
const app = express(); // สร้างแอป
app.use(express.json()); // แปลง JSON Request Body ก่อนเข้า Route
app.use(`${BASE_URL}/countries`, countriesRoute); // เปิด 5 Endpoints ของ Countries API
app.get(BASE_URL, (req, res) => res.send('running...')); // endpoint เช็คว่า server ทำงาน (ไม่ใช่ข้อ 2.1)
app.use((req, res, next) => next(new AppError(404, 'RESOURCE_NOT_FOUND', 'Route not found'))); // URL ที่ไม่มี route ให้ตอบ 404
app.use(errorHandler); // ต้องวางหลัง routes เพื่อรับ error ทั้งหมด รวม malformed JSON
app.listen(3000, () => { // เปิด server port 3000 ตาม Test Runner
    console.log(`Final Exam API: http://localhost:3000${BASE_URL}/countries`); // แสดง URL สำหรับทดสอบ
});
