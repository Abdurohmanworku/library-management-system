import {
  Body, Controller, Get, Param, ParseEnumPipe, ParseIntPipe, Patch, Post, Query, Req, UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';

// Keep request statuses local until Prisma exposes a matching generated enum.
enum BorrowStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  RETURNED = 'RETURNED',
}

interface AuthRequest {
  user: {
    id: number;
  };
}

import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { BorrowRequestsService } from './borrow-requests.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';

// Every route needs a login; @Roles() narrows the admin ones to librarians.
@Controller('borrow-requests')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BorrowRequestsController {
  constructor(private readonly service: BorrowRequestsService) {}

  // Patron: request every book on their reading list
  @Post()
  create(@Req() req: AuthRequest, @Body() dto: CreateBorrowRequestDto) {
    return this.service.create(req.user.id, dto);
  }

  // Patron: my own requests
  @Get('mine')
  findMine(@Req() req: AuthRequest) {
    return this.service.findMine(req.user.id);
  }

  // Admin: all requests, optionally ?status=PENDING
  @Get()
  @Roles(Role.LIBRARIAN)
  findAll(
    @Query('status', new ParseEnumPipe(BorrowStatus, { optional: true })) status?: BorrowStatus,
  ) {
    return this.service.findAll(status);
  }

  // Admin: approve / reject / mark returned (fine is computed on late returns)
  @Patch(':id')
  @Roles(Role.LIBRARIAN)
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateBorrowRequestDto) {
    return this.service.update(id, dto);
  }
}