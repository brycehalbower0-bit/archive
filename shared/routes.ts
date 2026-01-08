import { z } from 'zod';
import { insertItemSchema, updateItemSchema, loginSchema } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
  unauthorized: z.object({
    message: z.string(),
  }),
};

export const userSchema = z.object({
  id: z.number(),
  username: z.string(),
  email: z.string().optional(),
  googleId: z.string().optional(),
  role: z.enum(["admin", "user"]),
});

export const itemSchema = z.object({
  id: z.number(),
  userId: z.number(),
  userAssignedId: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  tags: z.array(z.string()),
  quantity: z.number(),
  condition: z.string().nullable(),
  location: z.string().nullable(),
  imageUrl: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const api = {
  auth: {
    login: {
      method: 'POST' as const,
      path: '/api/auth/login',
      input: loginSchema,
      responses: {
        200: userSchema,
        401: errorSchemas.unauthorized,
      },
    },
    signup: {
      method: 'POST' as const,
      path: '/api/auth/signup',
      input: loginSchema,
      responses: {
        201: userSchema,
        400: errorSchemas.validation,
      },
    },
    google: {
      method: 'POST' as const,
      path: '/api/auth/google',
      input: z.object({
        code: z.string(),
      }),
      responses: {
        200: userSchema,
        401: errorSchemas.unauthorized,
      },
    },
    googleUrl: {
      method: 'GET' as const,
      path: '/api/auth/google/url',
      responses: {
        200: z.object({ url: z.string() }),
      },
    },
    logout: {
      method: 'POST' as const,
      path: '/api/auth/logout',
      responses: {
        200: z.object({ message: z.string() }),
      },
    },
    me: {
      method: 'GET' as const,
      path: '/api/auth/me',
      responses: {
        200: userSchema,
        401: errorSchemas.unauthorized,
      },
    },
  },
  items: {
    list: {
      method: 'GET' as const,
      path: '/api/items',
      input: z.object({
        search: z.string().optional(),
      }).optional(),
      responses: {
        200: z.array(itemSchema),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/items/:id',
      responses: {
        200: itemSchema,
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/items',
      input: insertItemSchema,
      responses: {
        201: itemSchema,
        400: errorSchemas.validation,
      },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/items/:id',
      input: updateItemSchema,
      responses: {
        200: itemSchema,
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/items/:id',
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
  },
  preferences: {
    get: {
      method: 'GET' as const,
      path: '/api/preferences',
      responses: {
        200: z.object({
          themeMode: z.enum(['light', 'dark', 'system']),
          uiScale: z.enum(['small', 'medium', 'large']),
          customColors: z.object({
            primary: z.string().optional(),
            accent: z.string().optional(),
            background: z.string().optional(),
          }).nullable(),
        }),
      },
    },
    save: {
      method: 'PUT' as const,
      path: '/api/preferences',
      input: z.object({
        themeMode: z.enum(['light', 'dark', 'system']),
        uiScale: z.enum(['small', 'medium', 'large']),
        customColors: z.object({
          primary: z.string().optional(),
          accent: z.string().optional(),
          background: z.string().optional(),
        }).nullable(),
      }),
      responses: {
        200: z.object({
          themeMode: z.enum(['light', 'dark', 'system']),
          uiScale: z.enum(['small', 'medium', 'large']),
          customColors: z.object({
            primary: z.string().optional(),
            accent: z.string().optional(),
            background: z.string().optional(),
          }).nullable(),
        }),
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}

export type ItemInput = z.infer<typeof api.items.create.input>;
export type ItemResponse = z.infer<typeof itemSchema>;
export type UserResponse = z.infer<typeof userSchema>;
