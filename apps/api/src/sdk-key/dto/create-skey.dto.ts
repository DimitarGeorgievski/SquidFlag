import { Type } from 'class-transformer';
import { IsDate, IsOptional, IsUUID, MinDate } from 'class-validator';

export class CreateSdkKeyDto {
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  @MinDate(new Date())
  expiresAt?: Date;

  @IsOptional()
  @IsUUID()
  projectId?: string;

  @IsOptional()
  @IsUUID()
  environmentId?: string;
}
