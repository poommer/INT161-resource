export default class EntityDtoMapper {
    // แปลงเป็น Less Data DTO (Summary)
    static toSummaryDTO(entity) {
        return {
            id: entity.id,
            countryCode: entity.country_code,
            name:  entity.name,
            continent:  entity.continent,
            population:  entity.population
        };
    }

    // แปลงเป็น Full Data DTO
    static toDetailDTO(entity) {
        const {MSRP,buyPrice, ...data} = entity
        data.retailPrice = MSRP
        data.price = buyPrice
        return data
    }

    static map(entity, viewType) {
        if(viewType == 'summary') {
            return this.toSummaryDTO(entity)
        } else {
            return this.toDetailDTO(entity)
        }
    }
    static maps(entities, viewType) {
        const {totalItems} = entities
        let entitiesMap = {}
        if(viewType == 'full') {
            entitiesMap = entities.map(item => this.toDetailDTO(item))
        } else {
            entitiesMap = entities.map(item => this.toSummaryDTO(item))
        }
        if(totalItems) {
            entitiesMap.totalItems = totalItems
        }
        return entitiesMap
    }
}