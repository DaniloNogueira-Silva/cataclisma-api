import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Monstro, MonstroDocument } from './schemas/monstro.schema';

@Injectable()
export class MonstrosService {
  constructor(
    @InjectModel(Monstro.name)
    private readonly monstroModel: Model<MonstroDocument>,
  ) {}

  async findAll(isAdmin: boolean) {
    this.assertAdmin(isAdmin);
    const docs = await this.monstroModel
      .find({})
      .sort({ valorDesafio: 1, nome: 1 })
      .exec();
    return docs.map((d) => d.toJSON());
  }

  async findOne(id: string, isAdmin: boolean) {
    this.assertAdmin(isAdmin);
    const doc = await this.monstroModel.findById(id).exec();
    if (!doc) throw new NotFoundException('Monstro não encontrado');
    return doc.toJSON();
  }

  async create(data: Partial<Monstro>, userId: string, isAdmin: boolean) {
    this.assertAdmin(isAdmin);
    const nome = data.nome?.trim();
    if (!nome) {
      throw new BadRequestException('Nome do monstro é obrigatório');
    }

    const created = await this.monstroModel.create({
      nome,
      imagemUrl:
        typeof data.imagemUrl === 'string' ? data.imagemUrl.trim() : '',
      categoria: data.categoria ?? 'Personalizado',
      papel: data.papel?.trim() || 'Bestial',
      valorDesafio: Math.max(1, Number(data.valorDesafio) || 10),
      chefe: Boolean(data.chefe),
      descricao: data.descricao?.trim() || '',
      vidaMax: Math.max(1, Number(data.vidaMax) || 20),
      defesa: Math.max(0, Number(data.defesa) || 12),
      rd: data.rd !== undefined ? String(data.rd) : '0',
      pontosNox: Math.max(0, Number(data.pontosNox) || 0),
      energiaMax: Math.max(0, Number(data.energiaMax) || 0),
      deslocamento: data.deslocamento?.trim() || '9m',
      iniciativaBonus: Number(data.iniciativaBonus) || 0,
      resistencias: data.resistencias?.trim() || '',
      ataques: data.ataques?.trim() || '',
      habilidadeAssinatura: data.habilidadeAssinatura?.trim() || '',
      acaoChefe: data.acaoChefe?.trim() || '',
      tatica: data.tatica?.trim() || '',
      createdBy: new Types.ObjectId(userId),
    });

    return created.toJSON();
  }

  async update(id: string, data: Partial<Monstro>, isAdmin: boolean) {
    this.assertAdmin(isAdmin);
    const doc = await this.monstroModel.findById(id).exec();
    if (!doc) throw new NotFoundException('Monstro não encontrado');

    const originalCreator = doc.createdBy;
    if (typeof data.nome === 'string') {
      const trimmed = data.nome.trim();
      if (!trimmed) {
        throw new BadRequestException('Nome do monstro é obrigatório');
      }
      doc.nome = trimmed;
    }
    if (typeof data.imagemUrl === 'string') {
      doc.imagemUrl = data.imagemUrl.trim();
    }
    if (data.categoria !== undefined) doc.categoria = data.categoria;
    if (typeof data.papel === 'string') doc.papel = data.papel.trim();
    if (data.valorDesafio !== undefined) {
      doc.valorDesafio = Math.max(1, Number(data.valorDesafio) || 1);
    }
    if (typeof data.chefe === 'boolean') doc.chefe = data.chefe;
    if (typeof data.descricao === 'string')
      doc.descricao = data.descricao.trim();
    if (data.vidaMax !== undefined) {
      doc.vidaMax = Math.max(1, Number(data.vidaMax) || 1);
    }
    if (data.defesa !== undefined) {
      doc.defesa = Math.max(0, Number(data.defesa) || 0);
    }
    if (data.rd !== undefined) doc.rd = String(data.rd);
    if (data.pontosNox !== undefined) {
      doc.pontosNox = Math.max(0, Number(data.pontosNox) || 0);
    }
    if (data.energiaMax !== undefined) {
      doc.energiaMax = Math.max(0, Number(data.energiaMax) || 0);
    }
    if (typeof data.deslocamento === 'string') {
      doc.deslocamento = data.deslocamento.trim();
    }
    if (data.iniciativaBonus !== undefined) {
      doc.iniciativaBonus = Number(data.iniciativaBonus) || 0;
    }
    if (typeof data.resistencias === 'string') {
      doc.resistencias = data.resistencias.trim();
    }
    if (typeof data.ataques === 'string') doc.ataques = data.ataques.trim();
    if (typeof data.habilidadeAssinatura === 'string') {
      doc.habilidadeAssinatura = data.habilidadeAssinatura.trim();
    }
    if (typeof data.acaoChefe === 'string') {
      doc.acaoChefe = data.acaoChefe.trim();
    }
    if (typeof data.tatica === 'string') doc.tatica = data.tatica.trim();

    doc.createdBy = originalCreator;
    await doc.save();
    return doc.toJSON();
  }

  async remove(id: string, isAdmin: boolean) {
    this.assertAdmin(isAdmin);
    const doc = await this.monstroModel.findById(id).exec();
    if (!doc) throw new NotFoundException('Monstro não encontrado');
    await doc.deleteOne();
    return { ok: true };
  }

  private assertAdmin(isAdmin: boolean) {
    if (!isAdmin) {
      throw new ForbiddenException('Acesso restrito a administradores');
    }
  }
}
