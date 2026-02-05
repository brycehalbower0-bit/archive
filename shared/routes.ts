import { z } from 'zod';
import {
  insertItemSchema,
  updateItemSchema,
  loginSchema,
  insertAccountSchema,
  updateAccountSchema,
  insertCategorySchema,
  insertSubCategorySchema,
  insertTransactionSchema,
  updateTransactionSchema,
  insertRecurringTransactionSchema,
  updateRecurringTransactionSchema,
  insertGameSessionSchema,
  updateGameSessionSchema,
  createGameMoveSchema,
  updateDailyGauntletSchema,
  insertToolSettingsSchema,
  updateToolSettingsSchema,
  insertDashboardLayoutSchema,
  updateDashboardLayoutSchema,
  insertMovieSchema,
  updateMovieSchema,
  updateUserPermissionsSchema,
  featurePermissionTypes,
  type LeaderboardPeriod
} from './schema';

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

const featurePermissionSchema = z.object({
  id: z.number(),
  userId: z.number(),
  feature: z.enum(featurePermissionTypes),
  granted: z.boolean(),
  grantedBy: z.number(),
  grantedAt: z.string(),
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
  movies: {
    list: {
      method: 'GET' as const,
      path: '/api/movies',
      responses: {
        200: z.array(z.object({
          id: z.number(),
          userId: z.number(),
          name: z.string(),
          type: z.string(),
          ranking: z.string().nullable(),
          date: z.string().nullable(),
          genre: z.string().nullable(),
          comment: z.string().nullable(),
          createdAt: z.string(),
          updatedAt: z.string(),
        })),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/movies/:id',
      responses: {
        200: z.object({
          id: z.number(),
          userId: z.number(),
          name: z.string(),
          type: z.string(),
          ranking: z.string().nullable(),
          date: z.string().nullable(),
          genre: z.string().nullable(),
          comment: z.string().nullable(),
          createdAt: z.string(),
          updatedAt: z.string(),
        }),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/movies',
      input: insertMovieSchema,
      responses: {
        201: z.object({
          id: z.number(),
          userId: z.number(),
          name: z.string(),
          type: z.string(),
          ranking: z.string().nullable(),
          date: z.string().nullable(),
          genre: z.string().nullable(),
          comment: z.string().nullable(),
          createdAt: z.string(),
          updatedAt: z.string(),
        }),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/movies/:id',
      input: updateMovieSchema,
      responses: {
        200: z.object({
          id: z.number(),
          userId: z.number(),
          name: z.string(),
          type: z.string(),
          ranking: z.string().nullable(),
          date: z.string().nullable(),
          genre: z.string().nullable(),
          comment: z.string().nullable(),
          createdAt: z.string(),
          updatedAt: z.string(),
        }),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/movies/:id',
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
  toolSettings: {
    get: {
      method: 'GET' as const,
      path: '/api/tool-settings/:toolId',
      responses: {
        200: z.object({
          id: z.number(),
          userId: z.number(),
          toolId: z.string(),
          settings: z.record(z.unknown()),
          updatedAt: z.string(),
        }),
        404: errorSchemas.notFound,
      },
    },
    getAll: {
      method: 'GET' as const,
      path: '/api/tool-settings',
      responses: {
        200: z.array(z.object({
          id: z.number(),
          userId: z.number(),
          toolId: z.string(),
          settings: z.record(z.unknown()),
          updatedAt: z.string(),
        })),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/tool-settings',
      input: insertToolSettingsSchema,
      responses: {
        201: z.object({
          id: z.number(),
          userId: z.number(),
          toolId: z.string(),
          settings: z.record(z.unknown()),
          updatedAt: z.string(),
        }),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/tool-settings/:toolId',
      input: updateToolSettingsSchema,
      responses: {
        200: z.object({
          id: z.number(),
          userId: z.number(),
          toolId: z.string(),
          settings: z.record(z.unknown()),
          updatedAt: z.string(),
        }),
        404: errorSchemas.notFound,
      },
    },
  },
  dashboard: {
    layouts: {
      list: {
        method: 'GET' as const,
        path: '/api/dashboard/layouts',
        responses: {
          200: z.array(z.object({
            id: z.number(),
            userId: z.number(),
            name: z.string(),
            widgets: z.array(z.object({
              id: z.string(),
              widgetId: z.string(),
              toolId: z.string(),
              props: z.record(z.unknown()),
              position: z.object({
                row: z.number().int(),
                col: z.number().int(),
                width: z.number().int(),
                height: z.number().int(),
              }),
            })),
            columns: z.number().int(),
            isDefault: z.boolean(),
            createdAt: z.string(),
            updatedAt: z.string(),
          })),
        },
      },
      get: {
        method: 'GET' as const,
        path: '/api/dashboard/layouts/:id',
        responses: {
          200: z.object({
            id: z.number(),
            userId: z.number(),
            name: z.string(),
            widgets: z.array(z.object({
              id: z.string(),
              widgetId: z.string(),
              toolId: z.string(),
              props: z.record(z.unknown()),
              position: z.object({
                row: z.number().int(),
                col: z.number().int(),
                width: z.number().int(),
                height: z.number().int(),
              }),
            })),
            columns: z.number().int(),
            isDefault: z.boolean(),
            createdAt: z.string(),
            updatedAt: z.string(),
          }),
          404: errorSchemas.notFound,
        },
      },
      default: {
        method: 'GET' as const,
        path: '/api/dashboard/layouts/default',
        responses: {
          200: z.object({
            id: z.number(),
            userId: z.number(),
            name: z.string(),
            widgets: z.array(z.object({
              id: z.string(),
              widgetId: z.string(),
              toolId: z.string(),
              props: z.record(z.unknown()),
              position: z.object({
                row: z.number().int(),
                col: z.number().int(),
                width: z.number().int(),
                height: z.number().int(),
              }),
            })),
            columns: z.number().int(),
            isDefault: z.boolean(),
            createdAt: z.string(),
            updatedAt: z.string(),
          }).nullable(),
        },
      },
      create: {
        method: 'POST' as const,
        path: '/api/dashboard/layouts',
        input: insertDashboardLayoutSchema,
        responses: {
          201: z.object({
            id: z.number(),
            userId: z.number(),
            name: z.string(),
            widgets: z.array(z.object({
              id: z.string(),
              widgetId: z.string(),
              toolId: z.string(),
              props: z.record(z.unknown()),
              position: z.object({
                row: z.number().int(),
                col: z.number().int(),
                width: z.number().int(),
                height: z.number().int(),
              }),
            })),
            columns: z.number().int(),
            isDefault: z.boolean(),
            createdAt: z.string(),
            updatedAt: z.string(),
          }),
          400: errorSchemas.validation,
        },
      },
      update: {
        method: 'PUT' as const,
        path: '/api/dashboard/layouts/:id',
        input: updateDashboardLayoutSchema,
        responses: {
          200: z.object({
            id: z.number(),
            userId: z.number(),
            name: z.string(),
            widgets: z.array(z.object({
              id: z.string(),
              widgetId: z.string(),
              toolId: z.string(),
              props: z.record(z.unknown()),
              position: z.object({
                row: z.number().int(),
                col: z.number().int(),
                width: z.number().int(),
                height: z.number().int(),
              }),
            })),
            columns: z.number().int(),
            isDefault: z.boolean(),
            createdAt: z.string(),
            updatedAt: z.string(),
          }),
          404: errorSchemas.notFound,
        },
      },
      delete: {
        method: 'DELETE' as const,
        path: '/api/dashboard/layouts/:id',
        responses: {
          200: z.object({ message: z.string() }),
          404: errorSchemas.notFound,
        },
      },
      setDefault: {
        method: 'POST' as const,
        path: '/api/dashboard/layouts/:id/set-default',
        responses: {
          200: z.object({ message: z.string() }),
          404: errorSchemas.notFound,
        },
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
  games: {
    list: {
      method: 'GET' as const,
      path: '/api/games',
      responses: {
        200: z.array(z.object({
          gameType: z.enum(['wordle', 'crossword', 'wordsearch', 'sudoku', 'mathpuzzle', 'memorygame', 'minesweeper']),
          name: z.string(),
          description: z.string(),
        })),
      },
    },
    info: {
      method: 'GET' as const,
      path: '/api/games/:gameType/info',
      responses: {
        200: z.object({
          gameType: z.enum(['wordle', 'crossword', 'wordsearch', 'sudoku', 'mathpuzzle', 'memorygame', 'minesweeper']),
          name: z.string(),
          description: z.string(),
        }),
        404: errorSchemas.notFound,
      },
    },
    practiceConfig: {
      method: 'GET' as const,
      path: '/api/games/:gameType/practice-config',
      responses: {
        200: z.array(z.object({
          difficulty: z.enum(['easy', 'medium', 'hard', 'expert']),
          config: z.record(z.unknown()),
        })),
        404: errorSchemas.notFound,
      },
    },
    wordDefinition: {
      method: 'GET' as const,
      path: '/api/games/words/:word/definition',
      responses: {
        200: z.object({
          word: z.string(),
          phonetic: z.string().optional(),
          meanings: z.array(z.object({
            partOfSpeech: z.string(),
            definitions: z.array(z.object({
              definition: z.string(),
              example: z.string().optional(),
              synonyms: z.array(z.string()).optional(),
              antonyms: z.array(z.string()).optional(),
            })),
            synonyms: z.array(z.string()).optional(),
            antonyms: z.array(z.string()).optional(),
          })),
        }).nullable(),
        404: errorSchemas.notFound,
      },
    },
    sessions: {
      start: {
        method: 'POST' as const,
        path: '/api/games/:gameType/start',
        input: z.object({
          mode: z.enum(['daily', 'practice', 'gauntlet']),
          difficulty: z.enum(['easy', 'medium', 'hard', 'expert']),
          puzzleDate: z.string().optional(),
          puzzleId: z.string().optional(),
          customSettings: z.record(z.unknown()).optional(),
        }),
        responses: {
          201: z.object({
            id: z.number(),
            userId: z.number(),
            gameType: z.enum(['wordle', 'crossword', 'wordsearch', 'sudoku', 'mathpuzzle', 'memorygame', 'minesweeper']),
            mode: z.enum(['daily', 'practice', 'gauntlet']),
            difficulty: z.enum(['easy', 'medium', 'hard', 'expert']),
            puzzleDate: z.string().optional(),
            puzzleId: z.string(),
            state: z.record(z.unknown()),
            guesses: z.array(z.unknown()),
            completed: z.boolean(),
            won: z.boolean(),
            attempts: z.number(),
            maxAttempts: z.number(),
            startedAt: z.string(),
            completedAt: z.string().nullable(),
            createdAt: z.string(),
            updatedAt: z.string(),
          }),
          400: errorSchemas.validation,
        },
      },
      get: {
        method: 'GET' as const,
        path: '/api/games/sessions/:sessionId',
        responses: {
          200: z.object({
            id: z.number(),
            userId: z.number(),
            gameType: z.enum(['wordle', 'crossword', 'wordsearch', 'sudoku', 'mathpuzzle', 'memorygame', 'minesweeper']),
            mode: z.enum(['daily', 'practice', 'gauntlet']),
            difficulty: z.enum(['easy', 'medium', 'hard', 'expert']),
            puzzleDate: z.string().optional(),
            puzzleId: z.string(),
            state: z.record(z.unknown()),
            guesses: z.array(z.unknown()),
            completed: z.boolean(),
            won: z.boolean(),
            attempts: z.number(),
            maxAttempts: z.number(),
            startedAt: z.string(),
            completedAt: z.string().nullable(),
            createdAt: z.string(),
            updatedAt: z.string(),
          }),
          404: errorSchemas.notFound,
        },
      },
      update: {
        method: 'PUT' as const,
        path: '/api/games/sessions/:sessionId',
        input: createGameMoveSchema,
        responses: {
          200: z.object({
            session: z.object({
              id: z.number(),
              userId: z.number(),
              gameType: z.enum(['wordle', 'crossword', 'wordsearch', 'sudoku', 'mathpuzzle', 'memorygame', 'minesweeper']),
              mode: z.enum(['daily', 'practice', 'gauntlet']),
              difficulty: z.enum(['easy', 'medium', 'hard', 'expert']),
              puzzleDate: z.string().optional(),
              puzzleId: z.string(),
              state: z.record(z.unknown()),
              guesses: z.array(z.unknown()),
              completed: z.boolean(),
              won: z.boolean(),
              attempts: z.number(),
              maxAttempts: z.number(),
              startedAt: z.string(),
              completedAt: z.string().nullable(),
              createdAt: z.string(),
              updatedAt: z.string(),
            }),
            feedback: z.unknown().optional(),
            won: z.boolean(),
            lost: z.boolean(),
          }),
          400: errorSchemas.validation,
          404: errorSchemas.notFound,
        },
      },
      list: {
        method: 'GET' as const,
        path: '/api/games/sessions',
        input: z.object({
          gameType: z.enum(['wordle', 'crossword', 'wordsearch', 'sudoku', 'mathpuzzle', 'memorygame', 'minesweeper']).optional(),
          mode: z.enum(['daily', 'practice', 'gauntlet']).optional(),
          puzzleDate: z.string().optional(),
        }).optional(),
        responses: {
          200: z.array(z.object({
            id: z.number(),
            userId: z.number(),
            gameType: z.enum(['wordle', 'crossword', 'wordsearch', 'sudoku', 'mathpuzzle', 'memorygame', 'minesweeper']),
            mode: z.enum(['daily', 'practice', 'gauntlet']),
            difficulty: z.enum(['easy', 'medium', 'hard', 'expert']),
            puzzleDate: z.string().optional(),
            puzzleId: z.string(),
            state: z.record(z.unknown()),
            guesses: z.array(z.unknown()),
            completed: z.boolean(),
            won: z.boolean(),
            attempts: z.number(),
            maxAttempts: z.number(),
            startedAt: z.string(),
            completedAt: z.string().nullable(),
            createdAt: z.string(),
            updatedAt: z.string(),
          })),
        },
      },
      hint: {
        method: 'POST' as const,
        path: '/api/games/sessions/:sessionId/hint',
        responses: {
          200: z.object({
            hint: z.unknown(),
          }),
          404: errorSchemas.notFound,
        },
      },
    },
    stats: {
      list: {
        method: 'GET' as const,
        path: '/api/games/stats',
        responses: {
          200: z.array(z.object({
            id: z.number(),
            userId: z.number(),
            gameType: z.enum(['wordle', 'crossword', 'wordsearch', 'sudoku', 'mathpuzzle', 'memorygame', 'minesweeper']),
            totalGames: z.number(),
            gamesWon: z.number(),
            currentStreak: z.number(),
            maxStreak: z.number(),
            lastPlayedDate: z.string().nullable(),
            lastWonDate: z.string().nullable(),
            averageAttempts: z.number(),
            difficultyStats: z.record(z.object({
              gamesPlayed: z.number(),
              gamesWon: z.number(),
              averageAttempts: z.number(),
            })),
            updatedAt: z.string(),
          })),
        },
      },
      get: {
        method: 'GET' as const,
        path: '/api/games/stats/:gameType',
        responses: {
          200: z.object({
            id: z.number(),
            userId: z.number(),
            gameType: z.enum(['wordle', 'crossword', 'wordsearch', 'sudoku', 'mathpuzzle', 'memorygame', 'minesweeper']),
            totalGames: z.number(),
            gamesWon: z.number(),
            currentStreak: z.number(),
            maxStreak: z.number(),
            lastPlayedDate: z.string().nullable(),
            lastWonDate: z.string().nullable(),
            averageAttempts: z.number(),
            difficultyStats: z.record(z.object({
              gamesPlayed: z.number(),
              gamesWon: z.number(),
              averageAttempts: z.number(),
            })),
            updatedAt: z.string(),
          }),
          404: errorSchemas.notFound,
        },
      },
    },
    gauntlet: {
      get: {
        method: 'GET' as const,
        path: '/api/games/gauntlet/:date',
        responses: {
          200: z.object({
            id: z.number(),
            userId: z.number(),
            date: z.string(),
            games: z.array(z.object({
              gameType: z.enum(['wordle', 'crossword', 'wordsearch', 'sudoku', 'mathpuzzle', 'memorygame', 'minesweeper']),
              puzzleId: z.string(),
              difficulty: z.enum(['easy', 'medium', 'hard', 'expert']),
              order: z.number(),
              completed: z.boolean(),
              won: z.boolean(),
              attempts: z.number(),
              state: z.record(z.unknown()),
            })),
            completed: z.boolean(),
            gamesCompleted: z.number(),
            startedAt: z.string(),
            completedAt: z.string().nullable(),
          }),
        },
      },
      current: {
        method: 'GET' as const,
        path: '/api/games/gauntlet/current',
        responses: {
          200: z.object({
            id: z.number(),
            userId: z.number(),
            date: z.string(),
            games: z.array(z.object({
              gameType: z.enum(['wordle', 'crossword', 'wordsearch', 'sudoku', 'mathpuzzle', 'memorygame', 'minesweeper']),
              puzzleId: z.string(),
              difficulty: z.enum(['easy', 'medium', 'hard', 'expert']),
              order: z.number(),
              completed: z.boolean(),
              won: z.boolean(),
              attempts: z.number(),
              state: z.record(z.unknown()),
            })),
            completed: z.boolean(),
            gamesCompleted: z.number(),
            startedAt: z.string(),
            completedAt: z.string().nullable(),
          }),
        },
      },
      update: {
        method: 'PUT' as const,
        path: '/api/games/gauntlet/:id',
        input: updateDailyGauntletSchema,
        responses: {
          200: z.object({
            id: z.number(),
            userId: z.number(),
            date: z.string(),
            games: z.array(z.object({
              gameType: z.enum(['wordle', 'crossword', 'wordsearch', 'sudoku', 'mathpuzzle', 'memorygame', 'minesweeper']),
              puzzleId: z.string(),
              difficulty: z.enum(['easy', 'medium', 'hard', 'expert']),
              order: z.number(),
              completed: z.boolean(),
              won: z.boolean(),
              attempts: z.number(),
              state: z.record(z.unknown()),
            })),
            completed: z.boolean(),
            gamesCompleted: z.number(),
            startedAt: z.string(),
            completedAt: z.string().nullable(),
          }),
          404: errorSchemas.notFound,
        },
      },
      completeGame: {
        method: 'POST' as const,
        path: '/api/games/gauntlet/:id/complete-game',
        input: z.object({
          gameOrder: z.number(),
          won: z.boolean(),
          attempts: z.number(),
        }),
        responses: {
          200: z.object({
            id: z.number(),
            userId: z.number(),
            date: z.string(),
            games: z.array(z.object({
              gameType: z.enum(['wordle', 'crossword', 'wordsearch', 'sudoku', 'mathpuzzle', 'memorygame', 'minesweeper']),
              puzzleId: z.string(),
              difficulty: z.enum(['easy', 'medium', 'hard', 'expert']),
              order: z.number(),
              completed: z.boolean(),
              won: z.boolean(),
              attempts: z.number(),
              state: z.record(z.unknown()),
            })),
            completed: z.boolean(),
            gamesCompleted: z.number(),
            startedAt: z.string(),
            completedAt: z.string().nullable(),
          }),
          404: errorSchemas.notFound,
        },
      },
    },
    logs: {
      getSession: {
        method: 'GET' as const,
        path: '/api/games/logs/:sessionId',
        responses: {
          200: z.array(z.object({
            id: z.number(),
            userId: z.number(),
            sessionId: z.number(),
            gameType: z.enum(['wordle', 'crossword', 'wordsearch', 'sudoku', 'mathpuzzle', 'memorygame', 'minesweeper']),
            action: z.string(),
            details: z.record(z.unknown()),
            timestamp: z.string(),
          })),
          404: errorSchemas.notFound,
        },
      },
      list: {
        method: 'GET' as const,
        path: '/api/games/logs',
        input: z.object({
          sessionId: z.number().optional(),
          gameType: z.enum(['wordle', 'crossword', 'wordsearch', 'sudoku', 'mathpuzzle', 'memorygame', 'minesweeper']).optional(),
          limit: z.number().optional(),
        }).optional(),
        responses: {
          200: z.array(z.object({
            id: z.number(),
            userId: z.number(),
            sessionId: z.number(),
            gameType: z.enum(['wordle', 'crossword', 'wordsearch', 'sudoku', 'mathpuzzle', 'memorygame', 'minesweeper']),
            action: z.string(),
            details: z.record(z.unknown()),
            timestamp: z.string(),
          })),
        },
      },
    },
    leaderboard: {
      list: {
        method: 'GET' as const,
        path: '/api/games/leaderboard',
        input: z.object({
          gameType: z.enum(['wordle', 'crossword', 'wordsearch', 'sudoku', 'mathpuzzle', 'memorygame', 'minesweeper']).optional(),
          mode: z.enum(['daily', 'practice', 'gauntlet']).optional(),
          difficulty: z.enum(['easy', 'medium', 'hard', 'expert']).optional(),
          period: z.enum(['daily', 'weekly', 'monthly', 'all-time']).default('all-time'),
          limit: z.number().int().min(1).max(100).default(100),
        }).optional(),
        responses: {
          200: z.object({
            entries: z.array(z.object({
              id: z.number(),
              userId: z.number(),
              username: z.string(),
              gameType: z.enum(['wordle', 'crossword', 'wordsearch', 'sudoku', 'mathpuzzle', 'memorygame', 'minesweeper']),
              mode: z.enum(['daily', 'practice', 'gauntlet']),
              difficulty: z.enum(['easy', 'medium', 'hard', 'expert']),
              puzzleDate: z.string().optional(),
              score: z.number(),
              attempts: z.number(),
              duration: z.number().nullable(),
              won: z.boolean(),
              rank: z.number(),
              submittedAt: z.string(),
              createdAt: z.string(),
            })),
            userRank: z.number().nullable(),
            totalEntries: z.number(),
          }),
        },
      },
      submit: {
        method: 'POST' as const,
        path: '/api/games/leaderboard/submit',
        input: z.object({
          sessionId: z.number(),
          optIn: z.boolean().default(true),
        }),
        responses: {
          201: z.object({
            id: z.number(),
            rank: z.number(),
            message: z.string(),
          }),
          400: errorSchemas.validation,
          404: errorSchemas.notFound,
        },
      },
      userRank: {
        method: 'GET' as const,
        path: '/api/games/leaderboard/rank',
        input: z.object({
          gameType: z.enum(['wordle', 'crossword', 'wordsearch', 'sudoku', 'mathpuzzle', 'memorygame', 'minesweeper']).optional(),
          mode: z.enum(['daily', 'practice', 'gauntlet']).optional(),
          difficulty: z.enum(['easy', 'medium', 'hard', 'expert']).optional(),
          period: z.enum(['daily', 'weekly', 'monthly', 'all-time']).default('all-time'),
        }).optional(),
        responses: {
          200: z.object({
            rank: z.number().nullable(),
            entry: z.object({
              id: z.number(),
              userId: z.number(),
              username: z.string(),
              gameType: z.enum(['wordle', 'crossword', 'wordsearch', 'sudoku', 'mathpuzzle', 'memorygame', 'minesweeper']),
              mode: z.enum(['daily', 'practice', 'gauntlet']),
              difficulty: z.enum(['easy', 'medium', 'hard', 'expert']),
              puzzleDate: z.string().optional(),
              score: z.number(),
              attempts: z.number(),
              duration: z.number().nullable(),
              won: z.boolean(),
              rank: z.number().nullable(),
              submittedAt: z.string(),
              createdAt: z.string(),
            }).nullable(),
            totalEntries: z.number(),
          }),
        },
      },
    },
  },
  permissions: {
    // Admin: manage permissions for any user
    adminGetForUser: {
      method: 'GET' as const,
      path: '/api/admin/users/:id/permissions',
      responses: {
        200: z.array(featurePermissionSchema),
        404: errorSchemas.notFound,
      },
    },
    adminUpdateForUser: {
      method: 'PUT' as const,
      path: '/api/admin/users/:id/permissions',
      input: updateUserPermissionsSchema,
      responses: {
        200: z.array(featurePermissionSchema),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      },
    },
    // Current user: read-only view of own permissions
    me: {
      method: 'GET' as const,
      path: '/api/permissions/me',
      responses: {
        200: z.array(featurePermissionSchema),
        401: errorSchemas.unauthorized,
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
