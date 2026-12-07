import express from 'express'; // ใช้ Express Router
import * as service from '../services/countries-service.js'; // เรียกฟังก์ชันจัดการฐานข้อมูล
import { apiResponse } from './api-response.js'; // ใช้รูปแบบ response ร่วมกัน
import { validate } from '../middlewares/validate.js'; // ตรวจ input ก่อนเข้า handler
import { countriesQuerySchema, countryBodySchema, idParamsSchema } from '../schemas/countries-schema.js'; // กฎตรวจ query, body, params

const router = express.Router(); // สร้าง router ของ Countries API

router.get('/', validate({ query: countriesQuerySchema }), async (req, res) => { // GET List: ตรวจ query ก่อน
    const query = res.locals.input.query; // ใช้ค่าที่ Zod แปลงและตรวจแล้ว
    const [objects, totalItems] = await service.getAllObjects(query); // ดึงข้อมูลหน้าและจำนวนทั้งหมด
    return apiResponse(res, objects, { page: query.page, limit: query.limit, totalItems }); // คืน 200 พร้อม pagination
});

router.get('/:id', validate({ params: idParamsSchema }), async (req, res) => { // GET Detail: ตรวจ ID ก่อน
    const object = await service.getObject(res.locals.input.params.id); // ดึงประเทศพร้อมเมือง
    return apiResponse(res, object); // คืน 200 พร้อม Detail DTO
});

router.post('/', validate({ body: countryBodySchema }), async (req, res) => { // POST: ตรวจ body
    const object = await service.createObject(res.locals.input.body); // สร้างประเทศหลังตรวจซ้ำ
    return apiResponse(res, object, null, 201); // คืน 201 Created (ไม่มี pagination)
});

router.put('/:id', validate({ params: idParamsSchema, body: countryBodySchema }), async (req, res) => { // PUT: ตรวจ ID และ body
    const { params, body } = res.locals.input; // รับ input ที่ผ่าน validation แล้ว
    const object = await service.updateObject(params.id, body); // แก้ไขประเทศ
    return apiResponse(res, object); // คืน 200 พร้อม Mutation DTO
});

router.delete('/:id', validate({ params: idParamsSchema }), async (req, res) => { // DELETE: ตรวจ ID
    await service.removeObject(res.locals.input.params.id); // ตรวจเมืองและลบประเทศ
    return res.status(204).end(); // 204 No Content ต้องไม่มี body
});

export default router; // ส่ง router ให้ app.js นำไป mount
