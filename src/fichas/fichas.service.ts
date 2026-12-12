import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Ficha, FichaDocument } from './schemas/ficha.schema';

@Injectable()
export class FichasService {
  constructor(
    @InjectModel(Ficha.name) private readonly fichaModel: Model<FichaDocument>,
  ) {}

  // ── LIST (resumo) ────────────────────────────────────────────────────────
  async findAll(userId: string, showAll = false) {
    const query = showAll ? {} : { userId: new Types.ObjectId(userId) };
    const cursor = this.fichaModel
      .find(query)
      .select(
        'userId nome imagemUrl nivel classe origem vida vidaMax energia energiaMax nox noxMax defesa rd updatedAt',
      );

    if (showAll) {
      cursor.populate('userId', 'name email');
    }

    return cursor
      .lean({ virtuals: false })
      .exec()
      .then((docs) =>
        docs.map((d) => {
          const owner: unknown = d.userId;
          const populated =
            owner !== null &&
            typeof owner === 'object' &&
            '_id' in owner &&
            (owner as { _id?: Types.ObjectId })._id !== undefined
              ? (owner as {
                  _id: Types.ObjectId;
                  name?: string;
                  email?: string;
                })
              : null;
          const ownerId = populated
            ? populated._id.toString()
            : owner instanceof Types.ObjectId
              ? owner.toString()
              : typeof owner === 'string'
                ? owner
                : undefined;

          return {
            id: d._id,
            userId: ownerId,
            userName: populated?.name,
            userEmail: populated?.email,
            nome: d.nome,
            imagemUrl: d.imagemUrl ?? '',
            nivel: d.nivel,
            classe: d.classe,
            origem: d.origem,
            vida: d.vida,
            vidaMax: d.vidaMax,
            energia: d.energia,
            energiaMax: d.energiaMax,
            nox: d.nox,
            noxMax: d.noxMax,
            defesa: d.defesa,
            rd: d.rd,
            updatedAt: (d as unknown as { updatedAt?: Date }).updatedAt,
          };
        }),
      );
  }

  // ── GET ONE ──────────────────────────────────────────────────────────────
  async findOne(id: string, userId: string, isAdmin = false) {
    const ficha = await this.fichaModel.findById(id).exec();
    if (!ficha) throw new NotFoundException('Ficha not found');
    if (!isAdmin) this.assertOwner(ficha, userId);
    return ficha.toJSON();
  }

  // ── CREATE ───────────────────────────────────────────────────────────────
  async create(data: Partial<Ficha>, userId: string) {
    const created = await this.fichaModel.create({
      ...data,
      userId: new Types.ObjectId(userId),
    });
    return created.toJSON();
  }

  // ── UPDATE (PATCH) ───────────────────────────────────────────────────────
  async update(
    id: string,
    data: Partial<Ficha>,
    userId: string,
    isAdmin = false,
  ) {
    const ficha = await this.fichaModel.findById(id).exec();
    if (!ficha) throw new NotFoundException('Ficha not found');
    if (!isAdmin) this.assertOwner(ficha, userId);

    const originalOwner = ficha.userId;
    Object.assign(ficha, data);
    ficha.userId = originalOwner; // garante que não muda o dono
    await ficha.save();
    return ficha.toJSON();
  }

  // ── DELETE ───────────────────────────────────────────────────────────────
  async remove(id: string, userId: string, isAdmin = false) {
    const ficha = await this.fichaModel.findById(id).exec();
    if (!ficha) throw new NotFoundException('Ficha not found');
    if (!isAdmin) this.assertOwner(ficha, userId);
    await ficha.deleteOne();
    return { ok: true };
  }

  // ── helpers ──────────────────────────────────────────────────────────────
  private assertOwner(ficha: FichaDocument | null, userId: string) {
    if (!ficha) throw new NotFoundException('Ficha not found');
    if (ficha.userId.toString() !== userId) throw new ForbiddenException();
  }
}
