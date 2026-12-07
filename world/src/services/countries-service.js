import { prisma } from '../configs/prisma-client.js'; // ใช้ Prisma Client เดิม
import mapper from '../mapper/country-dto.js'; // แปลงข้อมูลก่อนส่งกลับ Route
import { AppError } from '../middlewares/error-handler.js'; // โยน error ให้ตัวจัดการส่วนกลาง

// GET /countries: กรองข้อมูลก่อนนับและแบ่งหน้า
export async function getAllObjects(query) {
    const { page, limit, search, continent, minPopulation, maxPopulation, hasCities } = query; // ทุกค่าผ่าน Zod แล้ว
    const where = {}; // สร้างเงื่อนไข Prisma แบบ dynamic (ทุกฟิลด์เชื่อมด้วย AND)
    if (search !== undefined) { // เมื่อผู้ใช้ส่ง search
        where.OR = [ // ตรงกับชื่อหรือรหัสอย่างใดอย่างหนึ่ง
            { name: { contains: search } }, // ค้นหาบางส่วนของชื่อ
            { country_code: { contains: search } }, // ค้นหาบางส่วนของรหัส
        ];
    }
    if (continent !== undefined) where.continent = continent; // กรองทวีปแบบตรงค่า ไม่ใช้ contains
    if (minPopulation !== undefined || maxPopulation !== undefined) { // มีการกรองประชากรอย่างน้อยหนึ่งด้าน
        where.population = {}; // สร้างเงื่อนไขช่วงประชากร
        if (minPopulation !== undefined) where.population.gte = BigInt(minPopulation); // มากกว่าหรือเท่ากับ (BigInt ตาม schema)
        if (maxPopulation !== undefined) where.population.lte = BigInt(maxPopulation); // น้อยกว่าหรือเท่ากับ
    }
    if (hasCities !== undefined) { // ต้องตรวจ undefined เพราะ false ก็เป็นค่าที่ใช้ได้
        where.cities = hasCities ? { some: {} } : { none: {} }; // some = มีเมือง, none = ไม่มีเมือง
    }
    const skip = (page - 1) * limit; // ข้ามข้อมูลของหน้าก่อนหน้า
    const [countries, totalItems] = await prisma.$transaction([ // อ่านข้อมูลและนับด้วยเงื่อนไขเดียวกัน
        prisma.countries.findMany({ where, skip, take: limit, orderBy: { id: 'asc' } }), // ดึงเฉพาะหน้าที่ร้องขอ
        prisma.countries.count({ where }), // นับข้อมูลทั้งหมดหลังกรอง แต่ก่อนแบ่งหน้า
    ]);
    return [mapper.maps(countries, 'summary'), totalItems]; // ส่ง Summary DTO และจำนวนทั้งหมดกลับ Route
}

// GET /countries/:id: ดึงประเทศพร้อมเมือง
export async function getObject(id) {
    const country = await prisma.countries.findUnique({ // ค้นหาด้วย primary key
        where: { id }, // id ผ่านการแปลงเป็น Number แล้ว
        include: { cities: { orderBy: { id: 'asc' } } }, // ใช้ Relation และเรียงเมืองตาม ID
    });
    if (!country) throw new AppError(404, 'RESOURCE_NOT_FOUND', `Country with id ${id} not found`); // ไม่พบประเทศ
    return mapper.map(country, 'full'); // แปลงเป็น Detail DTO พร้อม cities
}

// ใช้ร่วมกับ PUT และ DELETE เพื่อตรวจว่าประเทศมีอยู่จริง
async function requireCountry(id) {
    const country = await prisma.countries.findUnique({ where: { id } }); // ค้นหาประเทศตาม ID
    if (!country) throw new AppError(404, 'RESOURCE_NOT_FOUND', `Country with id ${id} not found`); // ไม่พบให้หยุดทำงาน
    return country; // คืนข้อมูลเดิมเมื่อพบ
}

// ใช้ร่วมกับ POST และ PUT เพราะฐานข้อมูลไม่มี UNIQUE ที่ code/name
async function checkDuplicate(data, id) {
    const where = { OR: [{ country_code: data.country_code }, { name: data.name }] }; // ตรวจรหัสหรือชื่อซ้ำ
    if (id !== undefined) where.NOT = { id }; // PUT ไม่นับ record ที่กำลังแก้ไขเป็นข้อมูลซ้ำ
    const duplicate = await prisma.countries.findFirst({ where }); // ค้นหาประเทศที่ตรงเงื่อนไข
    if (duplicate) throw new AppError(409, 'DUPLICATE_RESOURCE', `Country with code '${data.country_code}' or name '${data.name}' already exists`); // พบซ้ำให้หยุด
}

// POST /countries: เพิ่มประเทศ
export async function createObject(data) {
    await checkDuplicate(data); // ตรวจ code/name ก่อน INSERT
    const country = await prisma.countries.create({ data: { ...data, population: BigInt(data.population) } }); // แปลง population เป็น BigInt แล้วสร้าง record
    return mapper.map(country, 'full'); // Mutation DTO ไม่มี cities
}

// PUT /countries/:id: แก้ไขครบทุกฟิลด์
export async function updateObject(id, data) {
    await requireCountry(id); // ตรวจว่าประเทศมีอยู่ก่อน
    await checkDuplicate(data, id); // ตรวจซ้ำโดยยกเว้น ID ของตัวเอง
    const country = await prisma.countries.update({ where: { id }, data: { ...data, population: BigInt(data.population) } }); // UPDATE เฉพาะ ID ที่ระบุ
    return mapper.map(country, 'full'); // Mutation DTO ไม่มี cities
}

// DELETE /countries/:id: ลบได้เฉพาะประเทศที่ไม่มีเมือง
export async function removeObject(id) {
    await requireCountry(id); // ถ้าไม่พบให้คืน 404 ก่อน
    const cityCount = await prisma.cities.count({ where: { country_id: id } }); // นับเมืองที่มี Foreign Key ตรงกับประเทศนี้
    if (cityCount > 0) throw new AppError(409, 'RELATED_RESOURCE_EXISTS', `Cannot delete country with id ${id} because it has related cities`); // ยังมีเมือง ห้ามลบ
    await prisma.countries.delete({ where: { id } }); // ลบประเทศ (Route จะส่ง 204 ไม่มี body)
}
