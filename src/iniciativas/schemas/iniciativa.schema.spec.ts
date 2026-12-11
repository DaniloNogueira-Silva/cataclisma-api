import { model, models, Model, Types } from 'mongoose';
import { Iniciativa, IniciativaSchema } from './iniciativa.schema';

describe('IniciativaSchema', () => {
  const IniciativaModel: Model<Iniciativa> =
    (models.IniciativaTest as Model<Iniciativa>) ||
    model<Iniciativa>('IniciativaTest', IniciativaSchema);

  it('aplica defaults válidos para um combate vazio', () => {
    const doc = new IniciativaModel({ createdBy: new Types.ObjectId() });
    const json = doc.toJSON() as unknown as Record<string, unknown>;

    expect(doc.validateSync()).toBeUndefined();
    expect(json.id).toBeDefined();
    expect(json._id).toBeUndefined();
    expect(json.nome).toBe('Combate');
    expect(json.rodada).toBe(1);
    expect(json.turnoAtual).toBe(0);
    expect(json.ativo).toBe(true);
    expect(json.participantes).toEqual([]);
  });

  it('valida participantes do tipo jogador e inimigo com vida e iniciativa', () => {
    const doc = new IniciativaModel({
      createdBy: new Types.ObjectId(),
      nome: 'Assalto no Distrito do Neon',
      rodada: 2,
      turnoAtual: 1,
      participantes: [
        {
          id: 'p1',
          tipo: 'jogador',
          fichaId: '6a6d3ce42c088643de1e7d07',
          nome: 'Allie Voss',
          iniciativa: 19,
          vida: 22,
          vidaMax: 32,
          defesa: 16,
          notas: 'Escondida',
        },
        {
          id: 'e1',
          tipo: 'inimigo',
          nome: 'Prófago Bestial',
          iniciativa: 14,
          vida: 40,
          vidaMax: 40,
          defesa: 14,
          notas: 'Sangrando',
        },
      ],
    });

    expect(doc.validateSync()).toBeUndefined();
    expect(doc.participantes).toHaveLength(2);
    expect(doc.participantes[0].tipo).toBe('jogador');
    expect(doc.participantes[0].fichaId).toBe('6a6d3ce42c088643de1e7d07');
    expect(doc.participantes[1].tipo).toBe('inimigo');
    expect(doc.participantes[1].vidaMax).toBe(40);
  });
});
