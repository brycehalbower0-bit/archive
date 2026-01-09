import { z } from 'zod';
import { insertItemSchema, updateItemSchema, loginSchema, insertAccountSchema, updateAccountSchema, insertCategorySchema, insertSubCategorySchema, insertTransactionSchema, updateTransactionSchema, insertRecurringTransactionSchema, updateRecurringTransactionSchema } from './schema';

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
  role: z.enum(["admin", "user", "tester"]),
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
          language: z.enum(['en', 'de', 'es']),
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
        language: z.enum(['en', 'de', 'es']),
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
          language: z.enum(['en', 'de', 'es']),
          customColors: z.object({
            primary: z.string().optional(),
            accent: z.string().optional(),
            background: z.string().optional(),
          }).nullable(),
        }),
      },
    },
  },
  finance: {
    accounts: {
      list: {
        method: 'GET' as const,
        path: '/api/finance/accounts',
        responses: {
          200: z.array(z.object({
            id: z.number(),
            userId: z.number(),
            name: z.string(),
            balance: z.number(),
            createdAt: z.string(),
            updatedAt: z.string(),
          })),
        },
      },
      create: {
        method: 'POST' as const,
        path: '/api/finance/accounts',
        input: insertAccountSchema,
        responses: {
          201: z.object({
            id: z.number(),
            userId: z.number(),
            name: z.string(),
            balance: z.number(),
            createdAt: z.string(),
            updatedAt: z.string(),
          }),
          400: errorSchemas.validation,
        },
      },
      update: {
        method: 'PUT' as const,
        path: '/api/finance/accounts/:id',
        input: updateAccountSchema,
        responses: {
          200: z.object({
            id: z.number(),
            userId: z.number(),
            name: z.string(),
            balance: z.number(),
            createdAt: z.string(),
            updatedAt: z.string(),
          }),
          404: errorSchemas.notFound,
        },
      },
      delete: {
        method: 'DELETE' as const,
        path: '/api/finance/accounts/:id',
        responses: {
          204: z.void(),
          404: errorSchemas.notFound,
        },
      },
    },
    categories: {
      list: {
        method: 'GET' as const,
        path: '/api/finance/categories',
        responses: {
          200: z.array(z.object({
            id: z.number(),
            userId: z.number(),
            name: z.string(),
            createdAt: z.string(),
          })),
        },
      },
      create: {
        method: 'POST' as const,
        path: '/api/finance/categories',
        input: insertCategorySchema,
        responses: {
          201: z.object({
            id: z.number(),
            userId: z.number(),
            name: z.string(),
            createdAt: z.string(),
          }),
          400: errorSchemas.validation,
        },
      },
      delete: {
        method: 'DELETE' as const,
        path: '/api/finance/categories/:id',
        responses: {
          204: z.void(),
          404: errorSchemas.notFound,
        },
      },
    },
    subCategories: {
      list: {
        method: 'GET' as const,
        path: '/api/finance/sub-categories',
        input: z.object({
          categoryId: z.number().optional(),
        }).optional(),
        responses: {
          200: z.array(z.object({
            id: z.number(),
            userId: z.number(),
            categoryId: z.number(),
            name: z.string(),
            createdAt: z.string(),
          })),
        },
      },
      create: {
        method: 'POST' as const,
        path: '/api/finance/sub-categories',
        input: insertSubCategorySchema,
        responses: {
          201: z.object({
            id: z.number(),
            userId: z.number(),
            categoryId: z.number(),
            name: z.string(),
            createdAt: z.string(),
          }),
          400: errorSchemas.validation,
        },
      },
      delete: {
        method: 'DELETE' as const,
        path: '/api/finance/sub-categories/:id',
        responses: {
          204: z.void(),
          404: errorSchemas.notFound,
        },
      },
    },
    transactions: {
      list: {
        method: 'GET' as const,
        path: '/api/finance/transactions',
        input: z.object({
          accountId: z.number().optional(),
          categoryId: z.number().optional(),
          startDate: z.string().optional(),
          endDate: z.string().optional(),
        }).optional(),
        responses: {
          200: z.array(z.object({
            id: z.number(),
            userId: z.number(),
            accountId: z.number(),
            amount: z.number(),
            description: z.string(),
            categoryId: z.number().nullable(),
            subCategoryId: z.number().nullable(),
            date: z.string(),
            createdAt: z.string(),
            updatedAt: z.string(),
          })),
        },
      },
      create: {
        method: 'POST' as const,
        path: '/api/finance/transactions',
        input: insertTransactionSchema,
        responses: {
          201: z.object({
            id: z.number(),
            userId: z.number(),
            accountId: z.number(),
            amount: z.number(),
            description: z.string(),
            categoryId: z.number().nullable(),
            subCategoryId: z.number().nullable(),
            date: z.string(),
            createdAt: z.string(),
            updatedAt: z.string(),
          }),
          400: errorSchemas.validation,
        },
      },
      update: {
        method: 'PUT' as const,
        path: '/api/finance/transactions/:id',
        input: updateTransactionSchema,
        responses: {
          200: z.object({
            id: z.number(),
            userId: z.number(),
            accountId: z.number(),
            amount: z.number(),
            description: z.string(),
            categoryId: z.number().nullable(),
            subCategoryId: z.number().nullable(),
            date: z.string(),
            createdAt: z.string(),
            updatedAt: z.string(),
          }),
          404: errorSchemas.notFound,
        },
      },
      delete: {
        method: 'DELETE' as const,
        path: '/api/finance/transactions/:id',
        responses: {
          204: z.void(),
          404: errorSchemas.notFound,
        },
      },
    },
    recurringTransactions: {
      list: {
        method: 'GET' as const,
        path: '/api/finance/recurring-transactions',
        responses: {
          200: z.array(z.object({
            id: z.number(),
            userId: z.number(),
            accountId: z.number(),
            amount: z.number(),
            description: z.string(),
            categoryId: z.number().nullable(),
            subCategoryId: z.number().nullable(),
            frequency: z.enum(['daily', 'weekly', 'monthly', 'yearly']),
            startDate: z.string(),
            endDate: z.string().nullable(),
            nextDueDate: z.string(),
            isActive: z.boolean(),
            createdAt: z.string(),
            updatedAt: z.string(),
          })),
        },
      },
      create: {
        method: 'POST' as const,
        path: '/api/finance/recurring-transactions',
        input: insertRecurringTransactionSchema,
        responses: {
          201: z.object({
            id: z.number(),
            userId: z.number(),
            accountId: z.number(),
            amount: z.number(),
            description: z.string(),
            categoryId: z.number().nullable(),
            subCategoryId: z.number().nullable(),
            frequency: z.enum(['daily', 'weekly', 'monthly', 'yearly']),
            startDate: z.string(),
            endDate: z.string().nullable(),
            nextDueDate: z.string(),
            isActive: z.boolean(),
            createdAt: z.string(),
            updatedAt: z.string(),
          }),
          400: errorSchemas.validation,
        },
      },
      update: {
        method: 'PUT' as const,
        path: '/api/finance/recurring-transactions/:id',
        input: updateRecurringTransactionSchema,
        responses: {
          200: z.object({
            id: z.number(),
            userId: z.number(),
            accountId: z.number(),
            amount: z.number(),
            description: z.string(),
            categoryId: z.number().nullable(),
            subCategoryId: z.number().nullable(),
            frequency: z.enum(['daily', 'weekly', 'monthly', 'yearly']),
            startDate: z.string(),
            endDate: z.string().nullable(),
            nextDueDate: z.string(),
            isActive: z.boolean(),
            createdAt: z.string(),
            updatedAt: z.string(),
          }),
          404: errorSchemas.notFound,
        },
      },
      delete: {
        method: 'DELETE' as const,
        path: '/api/finance/recurring-transactions/:id',
        responses: {
          204: z.void(),
          404: errorSchemas.notFound,
        },
      },
      generate: {
        method: 'POST' as const,
        path: '/api/finance/recurring-transactions/generate',
        responses: {
          200: z.object({
            generated: z.number(),
            transactions: z.array(z.object({
              id: z.number(),
              userId: z.number(),
              accountId: z.number(),
              amount: z.number(),
              description: z.string(),
              categoryId: z.number().nullable(),
              subCategoryId: z.number().nullable(),
              date: z.string(),
              createdAt: z.string(),
              updatedAt: z.string(),
            })),
          }),
        },
      },
    },
    export: {
      method: 'GET' as const,
      path: '/api/finance/export',
      responses: {
        200: z.object({
          accounts: z.array(z.any()),
          categories: z.array(z.any()),
          subCategories: z.array(z.any()),
          transactions: z.array(z.any()),
          recurringTransactions: z.array(z.any()),
          exportDate: z.string(),
        }),
      },
    },
    import: {
      method: 'POST' as const,
      path: '/api/finance/import',
      input: z.object({
        accounts: z.array(z.any()).optional(),
        categories: z.array(z.any()).optional(),
        subCategories: z.array(z.any()).optional(),
        transactions: z.array(z.any()).optional(),
        recurringTransactions: z.array(z.any()).optional(),
        merge: z.boolean().default(false),
      }),
      responses: {
        200: z.object({
          imported: z.object({
            accounts: z.number(),
            categories: z.number(),
            subCategories: z.number(),
            transactions: z.number(),
            recurringTransactions: z.number(),
          }),
        }),
        400: errorSchemas.validation,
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
