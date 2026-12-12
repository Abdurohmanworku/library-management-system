import { IsDateString, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class CreateBookingDto {
  @IsInt()
  @Min(1)
  spaceId: number;

  // Full ISO timestamps (e.g. 2026-12-20T09:00:00.000Z). The client converts the
  // user's local date/time to ISO, which keeps timezones unambiguous.
  @IsDateString()
  startTime: string;

  @IsDateString()
  endTime: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  purpose?: string;
}