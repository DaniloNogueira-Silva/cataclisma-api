import { Model, model, models, Types } from 'mongoose';
import { Ficha, FichaSchema } from './ficha.schema';

describe('FichaSchema - habilidades de classe', () => {
  const FichaModel =
    (models.FichaTestModel as Model<Ficha> | undefined) ??
    model<Ficha>('FichaTestModel', FichaSchema);

  it('preserva os campos classe e nivel em habilidades no toJSON', () => {
    const doc = new FichaModel({
      userId: new Types.ObjectId(),
      nome: 'Kael',
      nivel: 3,
      classe: 'Duelista',
      habilidades: [
        {
          id: 'hab-1',
          nome: 'Nível 1 — [Reação | 2 PE] Aparar e Retaliar',
          descricao: 'Ao ser atacado corpo a corpo, soma +2 na Defesa.',
          origem: false,
          classe: true,
          nivel: 1,
        },
        {
          id: 'hab-2',
          nome: 'Nível 2 — [Passiva] Dança das Lâminas',
          descricao:
            'Sair do alcance corpo a corpo não gera Ataques de Oportunidade.',
          origem: false,
          classe: true,
          nivel: 2,
        },
      ],
    });

    const json = doc.toJSON() as unknown as Ficha;
    expect(json.habilidades).toHaveLength(2);
    expect(json.habilidades[0]).toMatchObject({
      id: 'hab-1',
      origem: false,
      classe: true,
      nivel: 1,
    });
    expect(json.habilidades[1]).toMatchObject({
      id: 'hab-2',
      origem: false,
      classe: true,
      nivel: 2,
    });
  });

  it('mantem compatibilidade com habilidades antigas sem classe ou nivel', () => {
    const doc = new FichaModel({
      userId: new Types.ObjectId(),
      habilidades: [
        {
          id: 'hab-old',
          nome: 'Memória Muscular',
          descricao: 'Vantagem em testes.',
          origem: true,
        },
      ],
    });

    const json = doc.toJSON() as unknown as Ficha;
    expect(json.habilidades[0]).toMatchObject({
      id: 'hab-old',
      origem: true,
      classe: false,
    });
    expect(json.habilidades[0].nivel).toBeUndefined();
  });
});
