/**
 * Relation query examples.
 * The paired relations.schema.prisma file shows the expected model names.
 * Rename delegates/fields to match your own schema.prisma.
 */

// ONE-TO-MANY (Country has many City records)
export function getCountriesWithCities(prisma) {
  return prisma.country.findMany({
    include: { cities: true },
  });
}

export function getCountriesWithCityNamed(prisma, cityName) {
  return prisma.country.findMany({
    where: {
      cities: {
        some: { name: { contains: cityName } },
      },
    },
    include: { cities: true },
  });
}

export function getCountriesWithoutCities(prisma) {
  return prisma.country.findMany({
    where: {
      cities: { none: {} },
    },
  });
}

export function createCountryWithCities(prisma, name, cityNames = []) {
  return prisma.country.create({
    data: {
      name,
      cities: {
        create: cityNames.map((cityName) => ({ name: cityName })),
      },
    },
    include: { cities: true },
  });
}

// MANY-TO-MANY (Student can enroll in many Course records, and vice versa)
export function getStudentsWithCourses(prisma) {
  return prisma.student.findMany({
    include: { courses: true },
  });
}

export function enrollStudentInCourses(prisma, studentId, courseIds) {
  return prisma.student.update({
    where: { id: studentId },
    data: {
      courses: {
        connect: courseIds.map((id) => ({ id })),
      },
    },
    include: { courses: true },
  });
}

export function removeStudentFromCourse(prisma, studentId, courseId) {
  return prisma.student.update({
    where: { id: studentId },
    data: {
      courses: {
        disconnect: { id: courseId },
      },
    },
    include: { courses: true },
  });
}
