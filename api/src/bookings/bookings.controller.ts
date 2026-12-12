import {
  Body, Controller, Get, Param, ParseEnumPipe, ParseIntPipe, Patch, Post, Query, Req, UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';

const BookingStatus = {
  CONFIRMED: 'CONFIRMED',
  CANCELLED: 'CANCELLED',
} as const;

type BookingStatus = (typeof BookingStatus)[keyof typeof BookingStatus];
import type { AuthRequest } from '../auth/auth-request.interface';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';

@Controller('bookings')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BookingsController {
  constructor(private readonly service: BookingsService) {}

  @Post()
  create(@Req() req: AuthRequest, @Body() dto: CreateBookingDto) {
    return this.service.create(req.user.id, dto);
  }

  @Get('mine')
  findMine(@Req() req: AuthRequest) {
    return this.service.findMine(req.user.id);
  }

  // Admin: view every booking, optionally ?spaceId=1&status=CONFIRMED
  @Get()
  @Roles(Role.LIBRARIAN)
  findAll(
    @Query('spaceId', new ParseIntPipe({ optional: true })) spaceId?: number,
    @Query('status', new ParseEnumPipe(BookingStatus, { optional: true })) status?: BookingStatus,
  ) {
    return this.service.findAll({ spaceId, status });
  }

  @Patch(':id/cancel')
  cancel(@Param('id', ParseIntPipe) id: number, @Req() req: AuthRequest) {
    return this.service.cancel(id, req.user);
  }
}