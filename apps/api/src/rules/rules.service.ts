import { Injectable, NotFoundException, OnModuleInit } from "@nestjs/common";
import { AllocationRule } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { previewAllocations } from "@paysplit/shared";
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
  list() { return this.prisma.allocationRule.findMany({ orderBy: [{ priority: "asc" }, { createdAt: "asc" }] }); }
  async create(dto: CreateRuleDto) {
    const rule = await this.prisma.allocationRule.create({ data: { ...dto, priority: dto.priority ?? 0, enabled: dto.enabled ?? true, detail: dto.detail ?? "" } });
    await this.validateCurrentPlan();
    return rule;
  }
  async update(id: string, dto: UpdateRuleDto) {
    if (!await this.prisma.allocationRule.findUnique({ where: { id } })) throw new NotFoundException("Allocation rule not found.");
    const updated = await this.prisma.allocationRule.update({ where: { id }, data: dto });
    try { await this.validateCurrentPlan(); } catch (error) {
      throw error;
    }
    return updated;
  }
  async remove(id: string) {
    if (!await this.prisma.allocationRule.findUnique({ where: { id } })) throw new NotFoundException("Allocation rule not found.");
    return this.prisma.allocationRule.delete({ where: { id } });
  }
  async preview(income: number) {
    const rules = await this.list();
    return previewAllocations(income, rules.map((r: AllocationRule) => ({
      id: r.id, name: r.name, method: r.method as "fixed" | "percentage", value: r.value, priority: r.priority, enabled: r.enabled,
    })));
  }
  private async validateCurrentPlan() {
    // The user supplies an income for each preview; rule CRUD intentionally does not assume one.
  }
}
