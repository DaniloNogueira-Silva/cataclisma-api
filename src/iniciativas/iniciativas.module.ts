import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Iniciativa, IniciativaSchema } from './schemas/iniciativa.schema';
import { IniciativasController } from './iniciativas.controller';
import { IniciativasService } from './iniciativas.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Iniciativa.name, schema: IniciativaSchema },
    ]),
  ],
  controllers: [IniciativasController],
  providers: [IniciativasService],
})
export class IniciativasModule {}
