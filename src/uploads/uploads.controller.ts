import { Body, Controller, Post, Request, UseGuards } from '@nestjs/common';
import { IsIn, IsString } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UploadsService, type PastaUpload } from './uploads.service';

class UploadImagemDto {
  @IsIn(['personagens', 'monstros'])
  pasta: PastaUpload;

  @IsString()
  dataBase64: string;
}

type AuthenticatedRequest = {
  user: {
    sub: string;
    isAdmin?: boolean;
  };
};

@UseGuards(JwtAuthGuard)
@Controller('uploads')
export class UploadsController {
  constructor(private readonly uploadsService: UploadsService) {}

  @Post('imagem')
  uploadImagem(
    @Body() body: UploadImagemDto,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.uploadsService.uploadImagem(
      body,
      req.user.sub,
      Boolean(req.user?.isAdmin),
    );
  }
}
