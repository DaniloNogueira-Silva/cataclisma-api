import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  Iniciativa,
  IniciativaDocument,
  ParticipanteIniciativa,
} from './schemas/iniciativa.schema';

@Injectable()
export class IniciativasService {
  constructor(
    @InjectModel(Iniciativa.name)
    private readonly iniciativaModel: Model<IniciativaDocument>,
  ) {}

  async findAll(isAdmin: boolean) {
    this.assertAdmin(isAdmin);
    const docs = await this.iniciativaModel
      .find({})
      .sort({ updatedAt: -1 })
      .exec();
    return docs.map((d) => d.toJSON());
  }

  async findOne(id: string, isAdmin: boolean) {
    this.assertAdmin(isAdmin);
    const doc = await this.iniciativaModel.findById(id).exec();
    if (!doc) throw new NotFoundException('Combate não encontrado');
    return doc.toJSON();
  }

  async create(data: Partial<Iniciativa>, userId: string, isAdmin: boolean) {
    this.assertAdmin(isAdmin);
    const participantes = this.ordenarParticipantes(data.participantes ?? []);
    const rodada = Math.max(1, Number(data.rodada) || 1);
    const turnoAtual = this.clampTurno(
      Number(data.turnoAtual) || 0,
      participantes.length,
    );

    const created = await this.iniciativaModel.create({
      nome: data.nome?.trim() || 'Combate',
      rodada,
      turnoAtual,
      ativo: data.ativo ?? true,
      participantes,
      createdBy: new Types.ObjectId(userId),
    });

    return created.toJSON();
  }

  async update(id: string, data: Partial<Iniciativa>, isAdmin: boolean) {
    this.assertAdmin(isAdmin);
    const doc = await this.iniciativaModel.findById(id).exec();
    if (!doc) throw new NotFoundException('Combate não encontrado');

    if (typeof data.nome === 'string') {
      doc.nome = data.nome.trim() || 'Combate';
    }
    if (typeof data.ativo === 'boolean') {
      doc.ativo = data.ativo;
    }
    if (Array.isArray(data.participantes)) {
      const ativoAtualId = doc.participantes[doc.turnoAtual]?.id;
      doc.participantes = this.ordenarParticipantes(data.participantes);
      if (data.turnoAtual === undefined && ativoAtualId) {
        const novoIdx = doc.participantes.findIndex(
          (p) => p.id === ativoAtualId,
        );
        doc.turnoAtual =
          novoIdx >= 0
            ? novoIdx
            : this.clampTurno(doc.turnoAtual, doc.participantes.length);
      }
    }
    if (data.rodada !== undefined) {
      doc.rodada = Math.max(1, Number(data.rodada) || 1);
    }
    if (data.turnoAtual !== undefined) {
      doc.turnoAtual = this.clampTurno(
        Number(data.turnoAtual) || 0,
        doc.participantes.length,
      );
    } else {
      doc.turnoAtual = this.clampTurno(
        doc.turnoAtual,
        doc.participantes.length,
      );
    }

    await doc.save();
    return doc.toJSON();
  }

  async avancarTurno(id: string, isAdmin: boolean, pularDerrotados = true) {
    this.assertAdmin(isAdmin);
    const doc = await this.iniciativaModel.findById(id).exec();
    if (!doc) throw new NotFoundException('Combate não encontrado');

    const total = doc.participantes.length;
    if (total === 0) return doc.toJSON();

    const existeVivo = doc.participantes.some((p) => p.vida > 0);
    let idx = this.clampTurno(doc.turnoAtual, total);
    let rodada = Math.max(1, doc.rodada || 1);

    for (let passo = 0; passo < total; passo++) {
      idx += 1;
      if (idx >= total) {
        idx = 0;
        rodada += 1;
      }
      if (!pularDerrotados || !existeVivo || doc.participantes[idx].vida > 0) {
        break;
      }
    }

    doc.turnoAtual = idx;
    doc.rodada = rodada;
    await doc.save();
    return doc.toJSON();
  }

  async voltarTurno(id: string, isAdmin: boolean) {
    this.assertAdmin(isAdmin);
    const doc = await this.iniciativaModel.findById(id).exec();
    if (!doc) throw new NotFoundException('Combate não encontrado');

    const total = doc.participantes.length;
    if (total === 0) return doc.toJSON();

    let idx = this.clampTurno(doc.turnoAtual, total) - 1;
    let rodada = Math.max(1, doc.rodada || 1);

    if (idx < 0) {
      if (rodada > 1) {
        rodada -= 1;
        idx = total - 1;
      } else {
        idx = 0;
      }
    }

    doc.turnoAtual = idx;
    doc.rodada = rodada;
    await doc.save();
    return doc.toJSON();
  }

  async remove(id: string, isAdmin: boolean) {
    this.assertAdmin(isAdmin);
    const doc = await this.iniciativaModel.findById(id).exec();
    if (!doc) throw new NotFoundException('Combate não encontrado');
    await doc.deleteOne();
    return { ok: true };
  }

  private assertAdmin(isAdmin: boolean) {
    if (!isAdmin) {
      throw new ForbiddenException('Acesso restrito a administradores');
    }
  }

  private ordenarParticipantes(
    lista: ParticipanteIniciativa[],
  ): ParticipanteIniciativa[] {
    return [...lista].sort((a, b) => {
      const diff = (Number(b.iniciativa) || 0) - (Number(a.iniciativa) || 0);
      return diff;
    });
  }

  private clampTurno(turno: number, total: number): number {
    if (total <= 0) return 0;
    return Math.min(Math.max(0, turno), total - 1);
  }
}
