import { model, models, Model, Types } from 'mongoose';
import { Monstro, MonstroSchema } from './monstro.schema';

describe('MonstroSchema', () => {
  const MonstroModel: Model<Monstro> =
    (models.MonstroTest as Model<Monstro>) ||
    model<Monstro>('MonstroTest', MonstroSchema);

  it('valida monstro customizado com valores padrão e transformação JSON', () => {
    const doc = new MonstroModel({
      createdBy: new Types.ObjectId(),
      nome: 'Prófago de Névoa',
      categoria: 'Prófagos',
      papel: 'Bestial',
      valorDesafio: 25,
      vidaMax: 42,
      defesa: 16,
      rd: '2',
      iniciativaBonus: 6,
      ataques: 'Garras (+7): 2d6 + 3 cortante',
    });

    expect(doc.validateSync()).toBeUndefined();
    const json = doc.toJSON() as unknown as Record<string, unknown>;
    expect(json.id).toBeDefined();
    expect(json._id).toBeUndefined();
    expect(json.nome).toBe('Prófago de Névoa');
    expect(json.chefe).toBe(false);
    expect(json.vidaMax).toBe(42);
  });

  it('exige nome obrigatório', () => {
    const doc = new MonstroModel({
      createdBy: new Types.ObjectId(),
    });
    expect(doc.validateSync()).toBeDefined();
  });
});
