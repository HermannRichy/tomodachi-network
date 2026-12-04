import { BadRequestException, type PipeTransform } from '@nestjs/common';
import { ApiBody, ApiQuery } from '@nestjs/swagger';
import { z } from 'zod';

z.config(z.locales.fr());

/** Valide et nettoie un corps ou des paramètres avec un schéma Zod. Erreur 400 lisible sinon. */
export class ZodPipe<T extends z.ZodType> implements PipeTransform<unknown, z.infer<T>> {
  constructor(private readonly schema: T) {}

  transform(value: unknown): z.infer<T> {
    const result = this.schema.safeParse(value ?? {});
    if (!result.success) {
      throw new BadRequestException({
        statusCode: 400,
        error: 'Bad Request',
        message: 'Certaines données sont invalides.',
        issues: result.error.issues.map((i) => ({ field: i.path.join('.') || null, message: i.message })),
      });
    }
    return result.data;
  }
}

/** Documente un corps de requête Zod dans Swagger. */
export const ApiZodBody = (schema: z.ZodType) =>
  ApiBody({ schema: z.toJSONSchema(schema, { io: 'input', unrepresentable: 'any' }) as object });

/** Documente des paramètres de requête Zod dans Swagger. */
export function ApiZodQuery(schema: z.ZodObject): MethodDecorator {
  const decorators = Object.entries(schema.shape).map(([name, field]) =>
    ApiQuery({ name, required: !(field as z.ZodType).safeParse(undefined).success }),
  );
  return (target, key, descriptor) => {
    decorators.forEach((d) => d(target, key, descriptor));
  };
}
