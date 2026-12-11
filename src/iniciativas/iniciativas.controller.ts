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
import { IniciativasService } from './iniciativas.service';
import { Iniciativa } from './schemas/iniciativa.schema';

type AuthenticatedRequest = {
  user: {
    sub: string;
    isAdmin?: boolean;
  };
};

@UseGuards(JwtAuthGuard)
@Controller('iniciativas')
export class IniciativasController {
  constructor(private readonly iniciativasService: IniciativasService) {}

  @Get()
  findAll(@Request() req: AuthenticatedRequest) {
    return this.iniciativasService.findAll(Boolean(req.user?.isAdmin));
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    return this.iniciativasService.findOne(id, Boolean(req.user?.isAdmin));
  }

  @Post()
  create(
    @Body() body: Partial<Iniciativa>,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.iniciativasService.create(
      body,
      req.user.sub,
      Boolean(req.user?.isAdmin),
    );
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() body: Partial<Iniciativa>,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.iniciativasService.update(id, body, Boolean(req.user?.isAdmin));
  }

  @Post(':id/proximo-turno')
  avancarTurno(
    @Param('id') id: string,
    @Body() body: { pularDerrotados?: boolean } | undefined,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.iniciativasService.avancarTurno(
      id,
      Boolean(req.user?.isAdmin),
      body?.pularDerrotados !== false,
    );
  }

  @Post(':id/turno-anterior')
  voltarTurno(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    return this.iniciativasService.voltarTurno(id, Boolean(req.user?.isAdmin));
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    return this.iniciativasService.remove(id, Boolean(req.user?.isAdmin));
  }
}
