import { BadRequestException, Injectable, NotFoundException, OnModuleInit } from "@nestjs/common";
import { AllocationRule as DbAllocationRule } from "@prisma/client";
import { previewAllocations } from "@paysplit/shared";
import { PrismaService } from "../prisma/prisma.service";
import { CreateRuleDto, UpdateRuleDto } from "./rules.dto";

const starterRules = [
  { name: "Savings", detail: "Emergency fund", method: "fixed", value: 12_000_000, priority: 1, enabled: true },
  { name: "Rent", detail: "Monthly housing", method: "fixed", value: 15_000_000, priority: 2, enabled: true },
  { name: "Family support", detail: "People who matter", method: "fixed", value: 5_000_000, priority: 3, enabled: true },
  { name: "Giving", detail: "Percentage allocation", method: "percentage", value: 10, priority: 4, enabled: true },
];

@Injectable()
export class RulesService implements OnModuleInit {
  constructor(private readonly prisma: PrismaService) {}
  async onModuleInit() {
    if (await this.prisma.allocationRule.count() === 0) {
      await this.prisma.allocationRule.createMany({ data: starterRules });
    }
  }
  list() {
    return this.prisma.allocationRule.findMany({ orderBy: [{ priority: "asc" }, { createdAt: "asc" }] });
  }
  async create(dto: CreateRuleDto) {
    this.assertRuleValue(dto.method, dto.value);
    return this.prisma.allocationRule.create({
      data: { ...dto, priority: dto.priority ?? 0, enabled: dto.enabled ?? true, detail: dto.detail ?? "" },
    });
  }
  async update(id: string, dto: UpdateRuleDto) {
    const current = await this.prisma.allocationRule.findUnique({ where: { id } });
    if (!current) throw new NotFoundException("Allocation rule not found.");
    this.assertRuleValue(dto.method ?? current.method, dto.value ?? current.value);
    return this.prisma.allocationRule.update({ where: { id }, data: dto });
  }
  async remove(id: string) {
    if (!await this.prisma.allocationRule.findUnique({ where: { id } })) throw new NotFoundException("Allocation rule not found.");
    return this.prisma.allocationRule.delete({ where: { id } });
  }
  async preview(income: number) {
    const rules = await this.list();
    try {
      return previewAllocations(income, rules.map((rule: DbAllocationRule) => ({
        id: rule.id,
        name: rule.name,
        method: rule.method as "fixed" | "percentage",
        value: rule.value,
        priority: rule.priority,
        enabled: rule.enabled,
      })));
    } catch (error) {
      throw new BadRequestException(error instanceof Error ? error.message : "Unable to calculate this allocation.");
    }
  }
  private assertRuleValue(method: string, value: number) {
    if (method === "percentage" && value > 100) {
      throw new BadRequestException("Percentage allocations cannot exceed 100%.");
    }
  }
}
