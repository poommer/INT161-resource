export class AppError extends Error { // สร้าง Error ที่กำหนด HTTP status และ code เองได้
    constructor(statusCode, errorCode, message) { // รับค่าจาก Service หรือ Validation
        super(message); // กำหนดข้อความใน Error
        this.statusCode = statusCode; // เก็บ HTTP status
        this.errorCode = errorCode; // เก็บ error code ตามโจทย์
    }
}

// Express 5 จะส่ง Error จาก async route ไปที่ middleware นี้อัตโนมัติ
export function errorHandler(err, req, res, next) { // ต้องมี 4 parameters เพื่อให้ Express รู้ว่าเป็น error middleware
    if (res.headersSent) return next(err); // ถ้าส่ง header ไปแล้ว ให้ Express จัดการต่อ
    let status = 500; // ค่าเริ่มต้นของข้อผิดพลาดที่ไม่รู้จัก
    let code = 'INTERNAL_SERVER_ERROR'; // ไม่ส่ง error ภายในออกไป
    let message = 'An unexpected error occurred'; // ข้อความปลอดภัยสำหรับ client
    if (err instanceof AppError) { // error ที่เรากำหนดเอง
        status = err.statusCode; // ใช้ status จาก AppError
        code = err.errorCode; // ใช้ code จาก AppError
        message = err.message; // ใช้ข้อความที่กำหนดไว้
    } else if (err.type === 'entity.parse.failed') { // express.json() อ่าน JSON ผิดรูปแบบ
        status = 400; // Request Body ไม่ถูกต้อง
        code = 'VALIDATION_ERROR'; // ใช้ code เดียวกับ validation
        message = 'Invalid JSON body'; // ไม่เปิดเผยรายละเอียด parser
    } else if (err.code === 'P2025') { // Prisma ไม่พบ record ตอน update/delete
        status = 404; // Resource not found
        code = 'RESOURCE_NOT_FOUND'; // code ตามโจทย์
        message = 'Country not found'; // ข้อความที่ปลอดภัย
    } else if (err.code === 'P2003') { // Foreign Key Constraint เช่นมีเมืองเพิ่มก่อนลบประเทศ
        status = 409; // Conflict
        code = 'RELATED_RESOURCE_EXISTS'; // ประเทศมีข้อมูลสัมพันธ์
        message = 'Country has related resources'; // ไม่เปิดเผย SQL หรือ constraint ภายใน
    } else if (err.code === 'P2002') { // Prisma unique constraint (สำรองสำหรับ constraint อื่น)
        status = 409; // Conflict
        code = 'DUPLICATE_RESOURCE'; // ข้อมูลซ้ำ
        message = 'Resource already exists'; // ข้อความปลอดภัย
    }
    if (status === 500) console.error(err); // บันทึก error ภายในฝั่ง server เท่านั้น
    return res.status(status).json({ success: false, error: { code, message } }); // รูปแบบเดียวทุก error ไม่มี timestamp
}
