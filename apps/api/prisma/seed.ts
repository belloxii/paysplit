import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
async function main() {
  if (await prisma.allocationRule.count()) return;
  await prisma.allocationRule.createMany({ data: [
    { name: "Savings", detail: "Emergency fund", method: "fixed", value: 12_000_000, priority: 1 },
    { name: "Rent", detail: "Monthly housing", method: "fixed", value: 15_000_000, priority: 2 },
    { name: "Family support", detail: "People who matter", method: "fixed", value: 5_000_000, priority: 3 },
    { name: "Giving", detail: "Percentage allocation", method: "percentage", value: 10, priority: 4 },
  ] });
}
main().finally(() => prisma.$disconnect());
