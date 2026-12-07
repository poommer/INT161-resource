// รวมรูปแบบ Success Response ทุก Endpoint เพื่อไม่ต้องเขียนซ้ำ
export function apiResponse(res, data, pagination = null, status = 200) {
    if (!pagination) return res.status(status).json({ success: true, data }); // GET Detail, POST และ PUT
    const { page, limit, totalItems } = pagination; // รับข้อมูลแบ่งหน้าจาก Route
    const totalPages = Math.ceil(totalItems / limit); // ปัดขึ้นเพื่อให้หน้าสุดท้ายรวมข้อมูลที่เหลือ
    return res.status(status).json({ // GET List ใช้ status 200
        success: true, // สถานะสำเร็จ
        data, // รายการ Summary DTO
        pagination: { // Metadata สำหรับ client
            total: totalItems, // จำนวนที่ตรงกับ filter ทั้งหมด
            page, // หน้าปัจจุบัน
            limit, // จำนวนข้อมูลต่อหน้า
            totalPages, // จำนวนหน้าทั้งหมด (ถ้าไม่พบข้อมูลจะเป็น 0)
            hasNextPage: page < totalPages, // มีหน้าถัดไปเมื่อยังไม่ถึงหน้าสุดท้าย
            hasPrevPage: page > 1, // มีหน้าก่อนหน้าเมื่อไม่ใช่หน้าแรก
        }, // ไม่ใส่ size หรือ timestamp เพราะโจทย์ไม่ได้กำหนด
    });
}
