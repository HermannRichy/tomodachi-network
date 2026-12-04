import { BadRequestException } from '@nestjs/common';
import { CreatePostInput } from '@tomodachi/types';
import { ZodPipe } from './zod.js';

describe('ZodPipe', () => {
  const pipe = new ZodPipe(CreatePostInput);

  it('applique les valeurs par défaut', () => {
    expect(pipe.transform({ text: '  Salut  ' })).toMatchObject({ text: 'Salut', visibility: 'public', mediaIds: [] });
  });

  it('renvoie des erreurs lisibles en français', () => {
    try {
      pipe.transform({ text: '' });
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(BadRequestException);
      const body = (e as BadRequestException).getResponse() as { issues: { field: string; message: string }[] };
      expect(body.issues[0]!.field).toBe('text');
      expect(body.issues[0]!.message).toMatch(/[Tt]rop petit|caractère/);
    }
  });
});
