import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { Types } from 'mongoose';
import { MonstrosService } from './monstros.service';
import { Monstro } from './schemas/monstro.schema';

describe('MonstrosService', () => {
  let service: MonstrosService;
  const findMock = jest.fn();
  const findByIdMock = jest.fn();
  const createMock = jest.fn();

  beforeEach(async () => {
    findMock.mockReset();
    findByIdMock.mockReset();
    createMock.mockReset();

    const moduleRef = await Test.createTestingModule({
      providers: [
        MonstrosService,
        {
          provide: getModelToken(Monstro.name),
          useValue: {
            find: findMock,
            findById: findByIdMock,
            create: createMock,
          },
        },
      ],
    }).compile();

    service = moduleRef.get(MonstrosService);
  });

  it('bloqueia acesso de usuários não administradores', async () => {
    await expect(service.findAll(false)).rejects.toThrow(ForbiddenException);
    await expect(
      service.create({ nome: 'Teste' }, new Types.ObjectId().toString(), false),
    ).rejects.toThrow(ForbiddenException);
    await expect(
      service.update(new Types.ObjectId().toString(), { nome: 'X' }, false),
    ).rejects.toThrow(ForbiddenException);
    await expect(
      service.remove(new Types.ObjectId().toString(), false),
    ).rejects.toThrow(ForbiddenException);
  });

  it('exige nome ao criar monstro', async () => {
    await expect(
      service.create({ nome: '   ' }, new Types.ObjectId().toString(), true),
    ).rejects.toThrow(BadRequestException);
  });

  it('cria e retorna monstro para admin', async () => {
    const adminId = new Types.ObjectId().toString();
    createMock.mockImplementation((payload: Record<string, unknown>) =>
      Promise.resolve({
        toJSON: () => ({ id: 'monstro-1', ...payload }),
      }),
    );

    const res = (await service.create(
      {
        nome: 'Sentinela Pesado',
        imagemUrl:
          'https://exemplo.supabase.co/storage/v1/object/public/cataclisma-media/monstros/a.webp',
        categoria: 'Humanos',
        valorDesafio: 35,
        vidaMax: 60,
        defesa: 17,
      },
      adminId,
      true,
    )) as {
      id: string;
      nome: string;
      imagemUrl: string;
      categoria: string;
      valorDesafio: number;
      vidaMax: number;
    };

    expect(res.id).toBe('monstro-1');
    expect(res.nome).toBe('Sentinela Pesado');
    expect(res.imagemUrl).toBe(
      'https://exemplo.supabase.co/storage/v1/object/public/cataclisma-media/monstros/a.webp',
    );
    expect(res.categoria).toBe('Humanos');
    expect(res.valorDesafio).toBe(35);
    expect(res.vidaMax).toBe(60);
  });

  it('atualiza monstro preservando o criador original', async () => {
    const creatorId = new Types.ObjectId();
    const doc = {
      _id: new Types.ObjectId(),
      createdBy: creatorId,
      nome: 'Velho Nome',
      imagemUrl: '',
      categoria: 'Personalizado',
      papel: 'Bestial',
      valorDesafio: 20,
      chefe: false,
      descricao: '',
      vidaMax: 30,
      defesa: 15,
      rd: '0',
      pontosNox: 0,
      deslocamento: '9m',
      iniciativaBonus: 4,
      resistencias: '',
      ataques: '',
      habilidadeAssinatura: '',
      acaoChefe: '',
      tatica: '',
      save: jest.fn().mockResolvedValue(undefined),
      toJSON: jest.fn(function (this: {
        _id: Types.ObjectId;
        nome: string;
        imagemUrl: string;
        vidaMax: number;
        chefe: boolean;
      }) {
        return {
          id: this._id,
          nome: this.nome,
          imagemUrl: this.imagemUrl,
          vidaMax: this.vidaMax,
          chefe: this.chefe,
        };
      }),
    };
    findByIdMock.mockReturnValue({ exec: jest.fn().mockResolvedValue(doc) });

    const res = (await service.update(
      doc._id.toString(),
      {
        nome: 'Novo Nome',
        imagemUrl: 'https://exemplo.supabase.co/monstro.webp',
        vidaMax: 90,
        chefe: true,
      },
      true,
    )) as { nome: string; imagemUrl: string; vidaMax: number; chefe: boolean };

    expect(doc.save).toHaveBeenCalledTimes(1);
    expect(doc.createdBy).toEqual(creatorId);
    expect(res.nome).toBe('Novo Nome');
    expect(res.imagemUrl).toBe('https://exemplo.supabase.co/monstro.webp');
    expect(res.vidaMax).toBe(90);
    expect(res.chefe).toBe(true);
  });

  it('retorna NotFoundException ao remover monstro inexistente', async () => {
    findByIdMock.mockReturnValue({ exec: jest.fn().mockResolvedValue(null) });
    await expect(
      service.remove(new Types.ObjectId().toString(), true),
    ).rejects.toThrow(NotFoundException);
  });
});
