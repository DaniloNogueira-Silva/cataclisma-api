import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Monstro, MonstroSchema } from './schemas/monstro.schema';
import { MonstrosController } from './monstros.controller';
import { MonstrosService } from './monstros.service';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Monstro.name, schema: MonstroSchema }]),
  ],
  controllers: [MonstrosController],
  providers: [MonstrosService],
})
export class MonstrosModule {}
