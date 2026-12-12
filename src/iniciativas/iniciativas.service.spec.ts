import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { Types } from 'mongoose';
import { IniciativasService } from './iniciativas.service';
import {
  Iniciativa,
  ParticipanteIniciativa,
} from './schemas/iniciativa.schema';

describe('IniciativasService', () => {
  let service: IniciativasService;
  const findMock = jest.fn();
  const findByIdMock = jest.fn();
  const createMock = jest.fn();

  beforeEach(async () => {
    findMock.mockReset();
    findByIdMock.mockReset();
    createMock.mockReset();

    const moduleRef = await Test.createTestingModule({
      providers: [
        IniciativasService,
        {
          provide: getModelToken(Iniciativa.name),
          useValue: {
            find: findMock,
            findById: findByIdMock,
            create: createMock,
          },
        },
      ],
    }).compile();

    service = moduleRef.get(IniciativasService);
  });

  function makeParticipante(
    overrides: Partial<ParticipanteIniciativa> & { id: string; nome: string },
  ): ParticipanteIniciativa {
    return {
      tipo: 'inimigo',
      fichaId: '',
      monstroId: '',
      imagemUrl: '',
      iniciativa: 10,
      vida: 20,
      vidaMax: 20,
      energia: 0,
      energiaMax: 0,
      nox: 0,
      noxMax: 0,
      defesa: 12,
      notas: '',
      ...overrides,
    };
  }

  function makeDoc(
    participantes: ParticipanteIniciativa[],
    rodada = 1,
    turnoAtual = 0,
  ) {
    const doc = {
      _id: new Types.ObjectId(),
      createdBy: new Types.ObjectId(),
      nome: 'Combate Teste',
      rodada,
      turnoAtual,
      ativo: true,
      participantes,
      save: jest.fn().mockResolvedValue(undefined),
      deleteOne: jest.fn().mockResolvedValue(undefined),
      toJSON: jest.fn(function (this: {
        _id: Types.ObjectId;
        nome: string;
        rodada: number;
        turnoAtual: number;
        ativo: boolean;
        participantes: ParticipanteIniciativa[];
      }) {
        return {
          id: this._id,
          nome: this.nome,
          rodada: this.rodada,
          turnoAtual: this.turnoAtual,
          ativo: this.ativo,
          participantes: this.participantes,
        };
      }),
    };
    return doc;
  }

  it('bloqueia acesso de usuários não administradores em todas as operações', async () => {
    await expect(service.findAll(false)).rejects.toThrow(ForbiddenException);
    await expect(
      service.create({ nome: 'Teste' }, new Types.ObjectId().toString(), false),
    ).rejects.toThrow(ForbiddenException);
    await expect(
      service.avancarTurno(new Types.ObjectId().toString(), false),
    ).rejects.toThrow(ForbiddenException);
    await expect(
      service.remove(new Types.ObjectId().toString(), false),
    ).rejects.toThrow(ForbiddenException);
  });

  it('ordena participantes em ordem decrescente de iniciativa ao criar combate', async () => {
    const adminId = new Types.ObjectId().toString();
    createMock.mockImplementation((payload: Record<string, unknown>) =>
      Promise.resolve({
        toJSON: () => ({ id: 'combate-1', ...payload }),
      }),
    );

    const res = (await service.create(
      {
        nome: 'Emboscada',
        participantes: [
          makeParticipante({
            id: 'a',
            nome: 'Gaya',
            tipo: 'jogador',
            iniciativa: 12,
          }),
          makeParticipante({
            id: 'b',
            nome: 'Prófago',
            tipo: 'inimigo',
            iniciativa: 21,
          }),
          makeParticipante({
            id: 'c',
            nome: 'Allie',
            tipo: 'jogador',
            iniciativa: 17,
          }),
        ],
      },
      adminId,
      true,
    )) as { participantes: ParticipanteIniciativa[] };

    expect(res.participantes.map((p) => p.nome)).toEqual([
      'Prófago',
      'Allie',
      'Gaya',
    ]);
  });

  it('avança turnos, pula derrotados e incrementa a rodada ao fechar o ciclo', async () => {
    const doc = makeDoc(
      [
        makeParticipante({
          id: '1',
          nome: 'Allie',
          tipo: 'jogador',
          iniciativa: 20,
          vida: 22,
        }),
        makeParticipante({
          id: '2',
          nome: 'Inimigo Caído',
          iniciativa: 15,
          vida: 0,
        }),
        makeParticipante({
          id: '3',
          nome: 'Nylan',
          tipo: 'jogador',
          iniciativa: 10,
          vida: 12,
        }),
      ],
      1,
      0,
    );
    findByIdMock.mockReturnValue({ exec: jest.fn().mockResolvedValue(doc) });

    // Do índice 0 pula o 1 (vida 0) e vai para o 2
    const r1 = (await service.avancarTurno(doc._id.toString(), true, true)) as {
      turnoAtual: number;
      rodada: number;
    };
    expect(r1.turnoAtual).toBe(2);
    expect(r1.rodada).toBe(1);

    // Do índice 2 volta ao 0 e sobe para rodada 2
    const r2 = (await service.avancarTurno(doc._id.toString(), true, true)) as {
      turnoAtual: number;
      rodada: number;
    };
    expect(r2.turnoAtual).toBe(0);
    expect(r2.rodada).toBe(2);
  });

  it('volta turno corretamente incluindo retorno para rodada anterior', async () => {
    const doc = makeDoc(
      [
        makeParticipante({ id: '1', nome: 'Allie', iniciativa: 20 }),
        makeParticipante({ id: '2', nome: 'Prófago', iniciativa: 12 }),
      ],
      2,
      0,
    );
    findByIdMock.mockReturnValue({ exec: jest.fn().mockResolvedValue(doc) });

    const res = (await service.voltarTurno(doc._id.toString(), true)) as {
      turnoAtual: number;
      rodada: number;
    };
    expect(res.rodada).toBe(1);
    expect(res.turnoAtual).toBe(1);
  });

  it('retorna NotFoundException quando combate não existe', async () => {
    findByIdMock.mockReturnValue({ exec: jest.fn().mockResolvedValue(null) });

    await expect(
      service.findOne(new Types.ObjectId().toString(), true),
    ).rejects.toThrow(NotFoundException);
  });
});
