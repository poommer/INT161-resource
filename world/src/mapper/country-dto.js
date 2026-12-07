export default class CountryDto { // รวมฟังก์ชันแปลงข้อมูล Country เป็น DTO
    static toSummaryDTO(entity) { // GET List ใช้เฉพาะ 5 ฟิลด์
        return {
            id: entity.id, // ID เป็น Int อยู่แล้ว
            countryCode: entity.country_code, // เปลี่ยน snake_case เป็น camelCase
            name: entity.name, // ชื่อประเทศ
            continent: entity.continent, // ทวีป
            population: Number(entity.population), // BigInt จาก Prisma ต้องแปลงเป็น JSON number
        };
    }

    static toDetailDTO(entity) { // ใช้กับ Detail, POST และ PUT
        const data = { // ระบุฟิลด์ชัดเจนเพื่อไม่ให้ created_at หลุดมา
            ...this.toSummaryDTO(entity), // ใช้ฟิลด์จาก Summary ซ้ำ
            region: entity.region, // ภูมิภาค
            surfaceArea: Number(entity.surface_area), // Decimal จาก Prisma แปลงเป็น number
            headOfState: entity.head_of_state, // ข้อความหรือ null
        };
        if (entity.cities !== undefined) { // เพิ่ม cities เฉพาะเมื่อ Service include มา (GET Detail)
            data.cities = entity.cities.map(city => ({ // แปลงแต่ละเมืองเป็น City DTO
                id: city.id, // ID เมือง
                name: city.name, // ชื่อเมือง
                district: city.district, // เขต
                population: city.population, // Int เป็น number อยู่แล้ว
                isCapital: city.is_capital, // เปลี่ยนชื่อฟิลด์เป็น camelCase
            })); // ถ้าไม่มีเมือง map จะได้ []
        }
        return data; // POST/PUT ไม่มี cities เพราะไม่ได้ include
    }

    static map(entity, viewType) { // แปลงข้อมูล 1 รายการ
        return viewType === 'summary' ? this.toSummaryDTO(entity) : this.toDetailDTO(entity); // เลือกประเภท DTO
    }

    static maps(entities, viewType) { // แปลงข้อมูลหลายรายการ
        return entities.map(entity => this.map(entity, viewType)); // map ทุก record เป็น DTO
    }
}
