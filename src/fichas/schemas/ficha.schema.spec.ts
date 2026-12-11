import { Model, model, models, Types } from 'mongoose';
import { Ficha, FichaSchema } from './ficha.schema';

describe('FichaSchema - regras atualizadas (Desperto, Mundano, Implantes)', () => {
  const FichaModel =
    (models.FichaTestModelV2 as Model<Ficha> | undefined) ??
    model<Ficha>('FichaTestModelV2', FichaSchema);

  it('preserva campos de Desperto (arquetipo, motor, estresse, apatia) e habilidades de classe', () => {
    const doc = new FichaModel({
      userId: new Types.ObjectId(),
      nome: 'Kael',
      nivel: 6,
      classe: 'Catalisador',
      tipo: 'desperto',
      arquetipo: 'Liberação',
      atributoMotor: 'vontade',
      estresseNox: 4,
      apatia: 2,
      implantes: [
        {
          id: 'imp-1',
          descricao: 'Braço Mk.I "Industrial"',
          cn: 1,
          slot: 'Braço',
          grau: 'Militar',
          condutorNox: true,
        },
      ],
      habilidades: [
        {
          id: 'hab-1',
          nome: 'Nível 1 — [Ação Padrão | 0 PN] Pulso de Fluxo',
          descricao: 'Dardo de Nox puro.',
          origem: false,
          classe: true,
          via: false,
          nivel: 1,
        },
      ],
    });

    const json = doc.toJSON() as unknown as Ficha;
    expect(json.tipo).toBe('desperto');
    expect(json.arquetipo).toBe('Liberação');
    expect(json.atributoMotor).toBe('vontade');
    expect(json.estresseNox).toBe(4);
    expect(json.apatia).toBe(2);
    expect(json.implantes[0]).toMatchObject({
      slot: 'Braço',
      grau: 'Militar',
      condutorNox: true,
    });
    expect(json.habilidades[0]).toMatchObject({
      classe: true,
      via: false,
      nivel: 1,
    });
  });

  it('preserva campos de Mundano (viaSuperacao, habilidades de via, manobras e armas com cargas)', () => {
    const doc = new FichaModel({
      userId: new Types.ObjectId(),
      nome: 'Dante',
      nivel: 5,
      classe: 'Rastreador',
      tipo: 'mundano',
      viaSuperacao: 'Arsenal Tático',
      nox: 0,
      noxMax: 0,
      armas: [
        {
          id: 'arma-1',
          nome: 'Submetralhadora',
          dano: '2d6',
          tipo: 'Perfurante',
          alcance: '20m',
          cargas: '5',
          especial: 'Modo Rajada',
        },
      ],
      habilidades: [
        {
          id: 'via-1',
          nome: 'Grau 1 (Nv.1) — [Passiva] Armeiro de Campo',
          descricao: 'Fabrica munição especial.',
          origem: false,
          classe: false,
          via: true,
          nivel: 1,
        },
      ],
      manobras: [
        {
          id: 'man-1',
          grau: 1,
          nome: 'Disparo de Precisão',
          custo: '1 PE',
          acao: 'Ação Rápida',
          descricao: '+3 no acerto e ignora cobertura parcial.',
        },
      ],
    });

    const json = doc.toJSON() as unknown as Ficha;
    expect(json.tipo).toBe('mundano');
    expect(json.viaSuperacao).toBe('Arsenal Tático');
    expect(json.armas[0].cargas).toBe('5');
    expect(json.habilidades[0]).toMatchObject({ via: true, nivel: 1 });
    expect(json.manobras).toHaveLength(1);
    expect(json.manobras[0]).toMatchObject({
      grau: 1,
      nome: 'Disparo de Precisão',
      custo: '1 PE',
    });
  });

  it('mantem compatibilidade com fichas antigas sem os campos novos', () => {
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
    expect(json.tipo).toBe('desperto');
    expect(json.estresseNox).toBe(0);
    expect(json.apatia).toBe(0);
    expect(json.manobras).toEqual([]);
    expect(json.habilidades[0]).toMatchObject({
      origem: true,
      classe: false,
      via: false,
    });
  });
});
