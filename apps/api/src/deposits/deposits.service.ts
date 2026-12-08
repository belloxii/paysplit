import { BadRequestException, Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { RulesService } from "../rules/rules.service";
import { CreateDepositDto } from "./deposits.dto";

@Injectable()
export class DepositsService {
  constructor(private readonly prisma: PrismaService, private readonly rules: RulesService) {}
  async list() {
    return this.prisma.deposit.findMany({ include: { allocations: true }, orderBy: { createdAt: "desc" }, take: 30 });
  }
  async simulate(dto: CreateDepositDto) {
    const existing = await this.prisma.deposit.findUnique({ where: { reference: dto.reference } });
    if (existing) return existing;
    let preview;
    try { preview = await this.rules.preview(dto.income); }
    catch (error) { throw new BadRequestException(error instanceof Error ? error.message : "Unable to allocate this deposit."); }
    return this.prisma.$transaction(async (tx) => {
      const deposit = await tx.deposit.create({
        data: { reference: dto.reference, income: preview.income, total: preview.totalAllocated, remaining: preview.remaining,
          allocations: { create: preview.allocations.map((line) => ({ ruleId: line.ruleId, name: line.name, amount: line.amount })) } },
        include: { allocations: true },
      });
      return deposit;
    });
  }
}
