import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { Types } from 'mongoose';
import { FichasService } from './fichas.service';
import { Ficha } from './schemas/ficha.schema';

describe('FichasService - permissões de admin e dono', () => {
  let service: FichasService;
  const findByIdMock = jest.fn();

  beforeEach(async () => {
    findByIdMock.mockReset();

    const moduleRef = await Test.createTestingModule({
      providers: [
        FichasService,
        {
          provide: getModelToken(Ficha.name),
          useValue: {
            findById: findByIdMock,
          },
        },
      ],
    }).compile();

    service = moduleRef.get(FichasService);
  });

  function makeFichaDoc(ownerId: Types.ObjectId) {
    const doc = {
      _id: new Types.ObjectId(),
      userId: ownerId,
      origem: '',
      save: jest.fn().mockResolvedValue(undefined),
      deleteOne: jest.fn().mockResolvedValue(undefined),
      toJSON: jest.fn(function (this: {
        userId: Types.ObjectId;
        origem: string;
      }) {
        return { userId: this.userId, origem: this.origem };
      }),
    };
    return doc;
  }

  it('permite que admin atualize ficha de outro usuário preservando o dono original', async () => {
    const ownerId = new Types.ObjectId();
    const adminId = new Types.ObjectId();
    const doc = makeFichaDoc(ownerId);
    findByIdMock.mockReturnValue({ exec: jest.fn().mockResolvedValue(doc) });

    const res = await service.update(
      doc._id.toString(),
      { origem: 'Desertor da Legião' },
      adminId.toString(),
      true,
    );

    expect(doc.save).toHaveBeenCalledTimes(1);
    expect(doc.userId).toEqual(ownerId);
    expect(res).toEqual({ userId: ownerId, origem: 'Desertor da Legião' });
  });

  it('bloqueia atualização quando usuário não é dono nem admin', async () => {
    const ownerId = new Types.ObjectId();
    const otherUserId = new Types.ObjectId();
    const doc = makeFichaDoc(ownerId);
    findByIdMock.mockReturnValue({ exec: jest.fn().mockResolvedValue(doc) });

    await expect(
      service.update(
        doc._id.toString(),
        { origem: 'Cartógrafo' },
        otherUserId.toString(),
        false,
      ),
    ).rejects.toThrow(ForbiddenException);
    expect(doc.save).not.toHaveBeenCalled();
  });

  it('permite que admin remova ficha de outro usuário', async () => {
    const ownerId = new Types.ObjectId();
    const adminId = new Types.ObjectId();
    const doc = makeFichaDoc(ownerId);
    findByIdMock.mockReturnValue({ exec: jest.fn().mockResolvedValue(doc) });

    const res = await service.remove(
      doc._id.toString(),
      adminId.toString(),
      true,
    );

    expect(doc.deleteOne).toHaveBeenCalledTimes(1);
    expect(res).toEqual({ ok: true });
  });

  it('retorna NotFoundException quando ficha não existe', async () => {
    findByIdMock.mockReturnValue({ exec: jest.fn().mockResolvedValue(null) });

    await expect(
      service.update(
        new Types.ObjectId().toString(),
        { origem: 'Coveiro' },
        new Types.ObjectId().toString(),
        true,
      ),
    ).rejects.toThrow(NotFoundException);
  });
});
