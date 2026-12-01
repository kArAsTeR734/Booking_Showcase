import { z } from 'zod';

export const sessionSchema = z.object({
    token: z.string().min(1),
    user: z.object({
        id: z.string().min(1),
        name: z.string(),
        surname: z.string(),
        email: z.email(),
    }),
});

export type Session = z.infer<typeof sessionSchema>;
export type User = Session['user'];
