import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { FichasModule } from './fichas/fichas.module';
import { IniciativasModule } from './iniciativas/iniciativas.module';
import { MonstrosModule } from './monstros/monstros.module';
import { UploadsModule } from './uploads/uploads.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRoot(process.env.MONGODB_URI ?? 'mongodb://localhost:27017/cataclisma'),
    AuthModule,
    UsersModule,
    FichasModule,
    IniciativasModule,
    MonstrosModule,
    UploadsModule,
  ],
})
export class AppModule {}
