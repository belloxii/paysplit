import { Type } from "class-transformer";
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Min, MinLength } from "class-validator";

export class CreateRuleDto {
  @IsString() @MinLength(1) name!: string;
  @IsOptional() @IsString() detail?: string;
  @IsIn(["fixed", "percentage"]) method!: "fixed" | "percentage";
  @IsInt() @Min(1) value!: number;
  @IsOptional() @IsInt() priority?: number;
  @IsOptional() @IsBoolean() enabled?: boolean;
}
export class UpdateRuleDto {
  @IsOptional() @IsString() @MinLength(1) name?: string;
  @IsOptional() @IsString() detail?: string;
  @IsOptional() @IsIn(["fixed", "percentage"]) method?: "fixed" | "percentage";
  @IsOptional() @IsInt() @Min(1) value?: number;
  @IsOptional() @IsInt() priority?: number;
  @IsOptional() @IsBoolean() enabled?: boolean;
}
export class PreviewRuleDto {
  @Type(() => Number) @IsInt() @Min(1) income!: number;
}
