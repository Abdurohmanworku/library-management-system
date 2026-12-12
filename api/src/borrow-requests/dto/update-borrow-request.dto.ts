import { IsDateString, IsEnum, IsOptional } from 'class-validator';

export enum BorrowStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  RETURNED = 'RETURNED',
}

export class UpdateBorrowRequestDto {
  @IsEnum(BorrowStatus)
  status: BorrowStatus;

  // Only with status APPROVED: overrides the default loan period.
  @IsOptional()
  @IsDateString()
  dueDate?: string;

  // Only with status RETURNED: defaults to "now". Lets a librarian record a past return.
  @IsOptional()
  @IsDateString()
  returnedAt?: string;
}