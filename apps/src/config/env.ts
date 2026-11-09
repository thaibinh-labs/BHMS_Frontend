import * as z from 'zod';

const EnvSchema = z.object({
  API_URL: z
    .string()
    .url()
    .regex(/^https?:\/\//),
  ENABLE_API_MOCKING: z
    .string()
    .refine((s) => s === 'true' || s === 'false')
    .transform((s) => s === 'true')
    .optional(),
});

export const parseEnv = (envVars: Record<string, string>) => {
  const parsedEnv = EnvSchema.safeParse(envVars);

  if (!parsedEnv.success) {
    throw new Error(
      `
      Invalid env provided.
      The following variables are missing or invalid:
      ${Object.entries(parsedEnv.error.flatten().fieldErrors)
        .map(([k, v]) => `- ${k}: ${v}`)
        .join('\n')}
      `,
    );
  }

  return parsedEnv.data;
};

const createEnv = () => {
  const envVars = Object.entries(import.meta.env).reduce<
    Record<string, string>
  >((acc, curr) => {
    const [key, value] = curr;

    if (key.startsWith('VITE_APP_')) {
      acc[key.replace('VITE_APP_', '')] = value;
    }

    return acc;
  }, {});

  return parseEnv(envVars);
};

export const env = createEnv();
