import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type IniciativaDocument = HydratedDocument<Iniciativa>;

@Schema({ _id: false })
export class ParticipanteIniciativa {
  @Prop({ required: true }) id: string;
  @Prop({ default: 'inimigo', enum: ['jogador', 'inimigo'] }) tipo:
    | 'jogador'
    | 'inimigo';
  @Prop({ default: '' }) fichaId: string;
  @Prop({ default: '' }) monstroId: string;
  @Prop({ default: '' }) imagemUrl: string;
  @Prop({ default: '' }) nome: string;
  @Prop({ default: 0 }) iniciativa: number;
  @Prop({ default: 10 }) vida: number;
  @Prop({ default: 10 }) vidaMax: number;
  @Prop({ default: 0 }) energia: number;
  @Prop({ default: 0 }) energiaMax: number;
  @Prop({ default: 0 }) nox: number;
  @Prop({ default: 0 }) noxMax: number;
  @Prop({ default: 10 }) defesa: number;
  @Prop({ default: '' }) notas: string;
}

@Schema({ timestamps: true })
export class Iniciativa {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  createdBy: Types.ObjectId;

  @Prop({ default: 'Combate' })
  nome: string;

  @Prop({ default: 1 })
  rodada: number;

  @Prop({ default: 0 })
  turnoAtual: number;

  @Prop({ default: true })
  ativo: boolean;

  @Prop({ type: [ParticipanteIniciativa], default: [] })
  participantes: ParticipanteIniciativa[];
}

export const IniciativaSchema = SchemaFactory.createForClass(Iniciativa);

IniciativaSchema.set('toJSON', {
  transform: (_doc: unknown, ret: unknown) => {
    const obj = ret as Record<string, unknown>;
    obj.id = obj._id;
    delete obj._id;
    delete obj.__v;
    return obj;
  },
});
