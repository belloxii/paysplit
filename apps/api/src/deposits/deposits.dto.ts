import { IsInt, IsString, Min, MinLength } from "class-validator";

export class CreateDepositDto {
  @IsInt() @Min(1) income!: number;
  @IsString() @MinLength(8) reference!: string;
}
