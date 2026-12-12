import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { MonstrosService } from './monstros.service';
import { Monstro } from './schemas/monstro.schema';

type AuthenticatedRequest = {
  user: {
    sub: string;
    isAdmin?: boolean;
  };
};

@UseGuards(JwtAuthGuard)
@Controller('monstros')
export class MonstrosController {
  constructor(private readonly monstrosService: MonstrosService) {}

  @Get()
  findAll(@Request() req: AuthenticatedRequest) {
    return this.monstrosService.findAll(Boolean(req.user?.isAdmin));
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    return this.monstrosService.findOne(id, Boolean(req.user?.isAdmin));
  }

  @Post()
  create(@Body() body: Partial<Monstro>, @Request() req: AuthenticatedRequest) {
    return this.monstrosService.create(
      body,
      req.user.sub,
      Boolean(req.user?.isAdmin),
    );
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() body: Partial<Monstro>,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.monstrosService.update(id, body, Boolean(req.user?.isAdmin));
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    return this.monstrosService.remove(id, Boolean(req.user?.isAdmin));
  }
}
