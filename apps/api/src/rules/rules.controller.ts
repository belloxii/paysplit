import { Body, Controller, Delete, Get, Param, Patch, Post } from "@nestjs/common";
import { CreateRuleDto, PreviewRuleDto, UpdateRuleDto } from "./rules.dto";
import { RulesService } from "./rules.service";

@Controller("rules")
export class RulesController {
  constructor(private readonly rules: RulesService) {}
  @Get() list() { return this.rules.list(); }
  @Post() create(@Body() dto: CreateRuleDto) { return this.rules.create(dto); }
  @Patch(":id") update(@Param("id") id: string, @Body() dto: UpdateRuleDto) { return this.rules.update(id, dto); }
  @Delete(":id") remove(@Param("id") id: string) { return this.rules.remove(id); }
  @Post("preview") preview(@Body() dto: PreviewRuleDto) { return this.rules.preview(dto.income); }
}
