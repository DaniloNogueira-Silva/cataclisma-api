import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type MonstroDocument = HydratedDocument<Monstro>;

export const CATEGORIAS_MONSTRO = [
  'Prófagos',
  'Humanos',
  'Despertos',
  'Corporações & Legião',
  'Aranha Negra',
  'Cibernéticos & Máquinas',
  'Fauna',
  'Personalizado',
] as const;

export type CategoriaMonstro = (typeof CATEGORIAS_MONSTRO)[number];

@Schema({ timestamps: true })
export class Monstro {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  createdBy: Types.ObjectId;

  @Prop({ required: true, trim: true })
  nome: string;

  @Prop({ default: '' })
  imagemUrl: string;

  @Prop({
    default: 'Personalizado',
    enum: CATEGORIAS_MONSTRO,
  })
  categoria: CategoriaMonstro;

  @Prop({ default: 'Bestial' })
  papel: string;

  @Prop({ default: 20 })
  valorDesafio: number;

  @Prop({ default: false })
  chefe: boolean;

  @Prop({ default: '' })
  descricao: string;

  @Prop({ default: 30 })
  vidaMax: number;

  @Prop({ default: 15 })
  defesa: number;

  @Prop({ default: '0' })
  rd: string;

  @Prop({ default: 0 })
  pontosNox: number;

  @Prop({ default: 0 })
  energiaMax: number;

  @Prop({ default: '9m' })
  deslocamento: string;

  @Prop({ default: 4 })
  iniciativaBonus: number;

  @Prop({ default: '' })
  resistencias: string;

  @Prop({ default: '' })
  ataques: string;

  @Prop({ default: '' })
  habilidadeAssinatura: string;

  @Prop({ default: '' })
  acaoChefe: string;

  @Prop({ default: '' })
  tatica: string;
}

export const MonstroSchema = SchemaFactory.createForClass(Monstro);

MonstroSchema.set('toJSON', {
  transform: (_doc: unknown, ret: unknown) => {
    const obj = ret as Record<string, unknown>;
    obj.id = obj._id;
    delete obj._id;
    delete obj.__v;
    return obj;
  },
});
