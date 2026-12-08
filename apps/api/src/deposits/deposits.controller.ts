import { Body, Controller, Get, Post } from "@nestjs/common";
import { CreateDepositDto } from "./deposits.dto";
import { DepositsService } from "./deposits.service";

@Controller("deposits")
export class DepositsController {
  constructor(private readonly deposits: DepositsService) {}
  @Get() list() { return this.deposits.list(); }
  @Post("simulate") simulate(@Body() dto: CreateDepositDto) { return this.deposits.simulate(dto); }
}
