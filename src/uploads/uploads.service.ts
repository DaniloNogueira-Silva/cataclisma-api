import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';

export type PastaUpload = 'personagens' | 'monstros';

export interface UploadImagemPayload {
  pasta: PastaUpload;
  dataBase64: string;
}

export interface UploadImagemResultado {
  url: string;
  path: string;
  contentType: string;
  sizeBytes: number;
}

const MAX_IMAGE_BYTES = 1024 * 1024; // 1 MB (imagens chegam comprimidas em WebP ~30–120 KB)
const DEFAULT_SUPABASE_URL = 'https://kwttaqjrczzauzyzhazs.supabase.co';
const DEFAULT_SUPABASE_BUCKET = 'cataclisma-media';
const DEFAULT_SUPABASE_PUBLISHABLE_KEY =
  'sb_publishable_sdbF3UrvcyTMihyFpDTcvg_6AGywFtb';

@Injectable()
export class UploadsService {
  private get supabaseUrl(): string {
    return (process.env.SUPABASE_URL ?? DEFAULT_SUPABASE_URL).replace(
      /\/+$/,
      '',
    );
  }

  private get supabaseBucket(): string {
    return process.env.SUPABASE_BUCKET ?? DEFAULT_SUPABASE_BUCKET;
  }

  private get supabaseKey(): string {
    return (
      process.env.SUPABASE_SERVICE_ROLE_KEY ??
      process.env.SUPABASE_KEY ??
      DEFAULT_SUPABASE_PUBLISHABLE_KEY
    );
  }

  detectarFormato(buffer: Buffer): { mime: string; ext: string } | null {
    if (buffer.length < 12) return null;

    // WebP: "RIFF" .... "WEBP"
    if (
      buffer[0] === 0x52 &&
      buffer[1] === 0x49 &&
      buffer[2] === 0x46 &&
      buffer[3] === 0x46 &&
      buffer[8] === 0x57 &&
      buffer[9] === 0x45 &&
      buffer[10] === 0x42 &&
      buffer[11] === 0x50
    ) {
      return { mime: 'image/webp', ext: 'webp' };
    }

    // PNG: 89 50 4E 47
    if (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    ) {
      return { mime: 'image/png', ext: 'png' };
    }

    // JPEG: FF D8 FF
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      return { mime: 'image/jpeg', ext: 'jpg' };
    }

    return null;
  }

  async uploadImagem(
    payload: UploadImagemPayload,
    userId: string,
    isAdmin: boolean,
  ): Promise<UploadImagemResultado> {
    const pasta = payload?.pasta;
    if (pasta !== 'personagens' && pasta !== 'monstros') {
      throw new BadRequestException(
        'Pasta inválida. Use "personagens" ou "monstros".',
      );
    }

    if (pasta === 'monstros' && !isAdmin) {
      throw new ForbiddenException(
        'Apenas o Mestre pode enviar imagens de monstros.',
      );
    }

    const raw = (payload?.dataBase64 ?? '').trim();
    if (!raw) {
      throw new BadRequestException('Imagem em base64 é obrigatória.');
    }

    const cleanBase64 = raw.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '');
    const buffer = Buffer.from(cleanBase64, 'base64');

    if (buffer.length === 0) {
      throw new BadRequestException('Arquivo de imagem vazio ou inválido.');
    }

    if (buffer.length > MAX_IMAGE_BYTES) {
      throw new BadRequestException(
        'Imagem muito grande após compressão (limite máximo: 1 MB).',
      );
    }

    const formato = this.detectarFormato(buffer);
    if (!formato) {
      throw new BadRequestException(
        'Formato não suportado. Envie uma imagem WebP, PNG ou JPEG válida.',
      );
    }

    const safeUser = (userId || 'anon').replace(/[^a-zA-Z0-9_-]/g, '');
    const nomeArquivo = `${safeUser}-${Date.now()}-${randomUUID().slice(0, 8)}.${formato.ext}`;
    const objectPath = `${pasta}/${nomeArquivo}`;
    const endpoint = `${this.supabaseUrl}/storage/v1/object/${this.supabaseBucket}/${objectPath}`;

    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          apikey: this.supabaseKey,
          Authorization: `Bearer ${this.supabaseKey}`,
          'Content-Type': formato.mime,
          'x-upsert': 'false',
          'cache-control': '31536000',
        },
        body: new Uint8Array(buffer),
      });
    } catch {
      throw new InternalServerErrorException(
        'Falha de conexão ao enviar imagem para o Supabase Storage.',
      );
    }

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new InternalServerErrorException(
        `Supabase Storage rejeitou o upload (${response.status}): ${detail || 'erro desconhecido'}`,
      );
    }

    const url = `${this.supabaseUrl}/storage/v1/object/public/${this.supabaseBucket}/${objectPath}`;
    return {
      url,
      path: objectPath,
      contentType: formato.mime,
      sizeBytes: buffer.length,
    };
  }
}
