import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { UploadsService } from './uploads.service';

const TINY_WEBP_BASE64 = 'UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=';

describe('UploadsService', () => {
  let service: UploadsService;
  const originalFetch = global.fetch;

  beforeEach(() => {
    service = new UploadsService();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('detecta magic bytes de WebP, PNG e JPEG e rejeita texto comum', () => {
    expect(
      service.detectarFormato(Buffer.from(TINY_WEBP_BASE64, 'base64')),
    ).toEqual({ mime: 'image/webp', ext: 'webp' });

    const pngHeader = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0,
    ]);
    expect(service.detectarFormato(pngHeader)).toEqual({
      mime: 'image/png',
      ext: 'png',
    });

    const jpgHeader = Buffer.from([
      0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0,
    ]);
    expect(service.detectarFormato(jpgHeader)).toEqual({
      mime: 'image/jpeg',
      ext: 'jpg',
    });

    expect(
      service.detectarFormato(Buffer.from('arquivo-de-texto-invalido')),
    ).toBeNull();
  });

  it('bloqueia upload de monstros para usuários não administradores', async () => {
    await expect(
      service.uploadImagem(
        { pasta: 'monstros', dataBase64: TINY_WEBP_BASE64 },
        'user123',
        false,
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('rejeita arquivo que não é imagem válida', async () => {
    const fakeBase64 = Buffer.from('not-an-image-at-all').toString('base64');
    await expect(
      service.uploadImagem(
        { pasta: 'personagens', dataBase64: fakeBase64 },
        'user123',
        false,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('envia WebP válido para o Supabase Storage e retorna a URL pública', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: jest.fn().mockResolvedValue('{"Key":"ok"}'),
    });
    global.fetch = fetchMock;

    const result = await service.uploadImagem(
      {
        pasta: 'personagens',
        dataBase64: `data:image/webp;base64,${TINY_WEBP_BASE64}`,
      },
      'user123',
      false,
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [calledUrl, calledInit] = fetchMock.mock.calls[0] as [
      string,
      RequestInit,
    ];
    expect(calledUrl).toContain(
      '/storage/v1/object/cataclisma-media/personagens/user123-',
    );
    expect(calledUrl.endsWith('.webp')).toBe(true);
    expect((calledInit.headers as Record<string, string>)['Content-Type']).toBe(
      'image/webp',
    );
    expect(result.url).toContain(
      '/storage/v1/object/public/cataclisma-media/personagens/user123-',
    );
    expect(result.contentType).toBe('image/webp');
    expect(result.sizeBytes).toBe(38);
  });

  it('permite admin enviar imagem para a pasta monstros', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: jest.fn().mockResolvedValue('{"Key":"ok"}'),
    });
    global.fetch = fetchMock;

    const result = await service.uploadImagem(
      { pasta: 'monstros', dataBase64: TINY_WEBP_BASE64 },
      'admin1',
      true,
    );

    expect(result.path).toMatch(/^monstros\/admin1-.*\.webp$/);
  });
});
