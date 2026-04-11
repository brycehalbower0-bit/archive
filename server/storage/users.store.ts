import type { User, UserPreferences, InsertUser } from "@shared/schema";
import type { Category, SubCategory } from "@shared/schema";
import { getBcrypt } from "../bcrypt-wrapper";
import type { StorageContext } from "./types";

/** Thrown by createUser when the requested username is already taken. */
export class UsernameTakenError extends Error {
  constructor(username: string) {
    super(`Username "${username}" is already taken`);
    this.name = "UsernameTakenError";
  }
}

// ---------------------------------------------------------------------------
// Module-level cache: userId → UserPreferences | undefined
// Invalidated on every saveUserPreferences call. No TTL.
// ---------------------------------------------------------------------------
const preferencesCache = new Map<number, UserPreferences | undefined>();

function invalidatePreferences(userId: number): void {
  preferencesCache.delete(userId);
}

// ==================== Default category initialisation ====================

/**
 * Initializes default budget categories and subcategories for a new user.
 * Synchronous – modifies ctx.data directly; caller is responsible for saving.
 */
export function initializeDefaultCategories(
  ctx: StorageContext,
  userId: number,
  language: "en" | "de" | "es" = "en"
): void {
  const now = new Date().toISOString();

  const defaultCategoriesByLang: Record<
    "en" | "de" | "es",
    Array<{ name: string; subCategories: string[] }>
  > = {
    en: [
      { name: "Food & Dining",    subCategories: ["Groceries", "Restaurants", "Coffee & Snacks", "Fast Food"] },
      { name: "Transportation",   subCategories: ["Gas/Fuel", "Public Transit", "Parking", "Car Maintenance"] },
      { name: "Housing",          subCategories: ["Rent/Mortgage", "Utilities", "Home Maintenance", "Insurance"] },
      { name: "Entertainment",    subCategories: ["Movies & TV", "Music", "Games", "Events"] },
      { name: "Shopping",         subCategories: ["Clothing", "Electronics", "Home & Garden", "Other"] },
      { name: "Healthcare",       subCategories: ["Doctor Visits", "Pharmacy", "Insurance", "Fitness"] },
      { name: "Income",           subCategories: ["Salary", "Freelance", "Investments", "Other"] },
      { name: "Other",            subCategories: [] },
    ],
    de: [
      { name: "Essen & Gastronomie", subCategories: ["Lebensmittel", "Restaurants", "Kaffee & Snacks", "Fast Food"] },
      { name: "Transport",           subCategories: ["Treibstoff", "Öffentliche Verkehrsmittel", "Parken", "Fahrzeugwartung"] },
      { name: "Wohnen",              subCategories: ["Miete/Hypothek", "Nebenkosten", "Hauswartung", "Versicherung"] },
      { name: "Unterhaltung",        subCategories: ["Filme & TV", "Musik", "Spiele", "Veranstaltungen"] },
      { name: "Einkaufen",           subCategories: ["Kleidung", "Elektronik", "Haus & Garten", "Sonstiges"] },
      { name: "Gesundheit",          subCategories: ["Arztbesuche", "Apotheke", "Versicherung", "Fitness"] },
      { name: "Einkommen",           subCategories: ["Gehalt", "Freelance", "Investitionen", "Sonstiges"] },
      { name: "Sonstiges",           subCategories: [] },
    ],
    es: [
      { name: "Comida y Restaurantes", subCategories: ["Comestibles", "Restaurantes", "Café y Aperitivos", "Comida Rápida"] },
      { name: "Transporte",            subCategories: ["Combustible", "Transporte Público", "Estacionamiento", "Mantenimiento del Coche"] },
      { name: "Vivienda",              subCategories: ["Alquiler/Hipoteca", "Servicios", "Mantenimiento del Hogar", "Seguro"] },
      { name: "Entretenimiento",       subCategories: ["Películas y TV", "Música", "Juegos", "Eventos"] },
      { name: "Compras",               subCategories: ["Ropa", "Electrónicos", "Hogar y Jardín", "Otros"] },
      { name: "Salud",                 subCategories: ["Visitas al Médico", "Farmacia", "Seguro", "Fitness"] },
      { name: "Ingresos",              subCategories: ["Salario", "Freelance", "Inversiones", "Otros"] },
      { name: "Otros",                 subCategories: [] },
    ],
  };

  const defaultCategories = defaultCategoriesByLang[language] || defaultCategoriesByLang.en;

  for (const categoryData of defaultCategories) {
    const categoryType: "income" | "expense" =
      categoryData.name.toLowerCase().includes("income") ||
      categoryData.name.toLowerCase().includes("einkommen") ||
      categoryData.name.toLowerCase().includes("ingresos")
        ? "income"
        : "expense";

    const category: Category = {
      id: ctx.data.nextCategoryId++,
      userId,
      name: categoryData.name,
      type: categoryType,
      createdAt: now,
    };
    ctx.data.categories.push(category);

    for (const subCategoryName of categoryData.subCategories) {
      const subCategory: SubCategory = {
        id: ctx.data.nextSubCategoryId++,
        userId,
        categoryId: category.id,
        name: subCategoryName,
        createdAt: now,
      };
      ctx.data.subCategories.push(subCategory);
    }
  }
}

// ==================== User CRUD ====================

export async function getUserByUsername(
  ctx: StorageContext,
  username: string
): Promise<User | undefined> {
  return ctx.data.users.find(u => u.username === username);
}

export async function getUserById(
  ctx: StorageContext,
  id: number
): Promise<User | undefined> {
  return ctx.data.users.find(u => u.id === id);
}

export async function getUserByGoogleId(
  ctx: StorageContext,
  googleId: string
): Promise<User | undefined> {
  return ctx.data.users.find(u => u.googleId === googleId);
}

export async function getAllUsers(ctx: StorageContext): Promise<User[]> {
  return [...ctx.data.users];
}

export async function createUser(
  ctx: StorageContext,
  insertUser: InsertUser
): Promise<User> {
  // Uniqueness check + slot reservation in a single synchronous block — no
  // await between the check and the push, so no concurrent call can slip
  // through the same gap. bcrypt.hash() happens after the slot is taken.
  if (ctx.data.users.some(u => u.username === insertUser.username)) {
    throw new UsernameTakenError(insertUser.username);
  }

  const user: User = {
    id: ctx.data.nextUserId++,
    username: insertUser.username,
    password: "", // placeholder — filled in after hash below
    role: insertUser.role || "user",
    createdAt: new Date(),
  };
  ctx.data.users.push(user); // slot reserved before first await

  const bcrypt = await getBcrypt();
  user.password = await bcrypt.hash(insertUser.password, 10);

  const prefs = await getUserPreferences(ctx, user.id);
  const language = (prefs?.language || "en") as "en" | "de" | "es";

  initializeDefaultCategories(ctx, user.id, language);

  await ctx.forceSave();
  return user;
}

export async function createGoogleUser(
  ctx: StorageContext,
  googleId: string,
  email: string,
  name: string
): Promise<User> {
  const user: User = {
    id: ctx.data.nextUserId++,
    username: name || email.split("@")[0],
    password: "",
    googleId,
    email,
    role: "user",
    createdAt: new Date(),
  };
  ctx.data.users.push(user);

  const prefs = await getUserPreferences(ctx, user.id);
  const language = (prefs?.language || "en") as "en" | "de" | "es";

  initializeDefaultCategories(ctx, user.id, language);

  await ctx.forceSave();
  return user;
}

export async function updateGoogleUserInfo(
  ctx: StorageContext,
  userId: number,
  email: string,
  name: string
): Promise<User> {
  const user = ctx.data.users.find(u => u.id === userId);
  if (!user) {
    throw new Error("User not found");
  }
  if (email && email !== user.email) {
    user.email = email;
  }
  const newUsername = name || email.split("@")[0];
  if (newUsername && newUsername !== user.username) {
    user.username = newUsername;
  }
  await ctx.forceSave();
  return user;
}

export async function updateUserRole(
  ctx: StorageContext,
  userId: number,
  role: "admin" | "user" | "tester"
): Promise<User> {
  const user = ctx.data.users.find(u => u.id === userId);
  if (!user) {
    throw new Error("User not found");
  }
  user.role = role;
  await ctx.forceSave();
  return user;
}

export async function updateUserPassword(
  ctx: StorageContext,
  userId: number,
  hashedPassword: string
): Promise<User> {
  const user = ctx.data.users.find(u => u.id === userId);
  if (!user) {
    throw new Error("User not found");
  }
  user.password = hashedPassword;
  await ctx.forceSave();
  return user;
}

// ==================== User Preferences ====================

export async function getUserPreferences(
  ctx: StorageContext,
  userId: number
): Promise<UserPreferences | undefined> {
  if (preferencesCache.has(userId)) return preferencesCache.get(userId);
  const prefs = ctx.data.userPreferences.find(p => p.userId === userId);
  preferencesCache.set(userId, prefs);
  return prefs;
}

export async function saveUserPreferences(
  ctx: StorageContext,
  prefs: UserPreferences
): Promise<UserPreferences> {
  const index = ctx.data.userPreferences.findIndex(p => p.userId === prefs.userId);
  if (index >= 0) {
    ctx.data.userPreferences[index] = prefs;
  } else {
    ctx.data.userPreferences.push(prefs);
  }
  invalidatePreferences(prefs.userId);
  await ctx.forceSave();
  return prefs;
}
