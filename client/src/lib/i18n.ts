import type { Language } from "@/contexts/PreferencesContext";

export type TranslationKey = 
  // Settings
  | "settings.title"
  | "settings.description"
  | "settings.account"
  | "settings.appearance"
  | "settings.theme"
  | "settings.theme.light"
  | "settings.theme.dark"
  | "settings.theme.system"
  | "settings.uiSize"
  | "settings.uiSize.small"
  | "settings.uiSize.medium"
  | "settings.uiSize.large"
  | "settings.language"
  | "settings.language.english"
  | "settings.language.german"
  | "settings.language.spanish"
  | "settings.customColors"
  | "settings.customColors.description"
  | "settings.customColors.primary"
  | "settings.customColors.accent"
  | "settings.customColors.background"
  | "settings.customColors.apply"
  | "settings.customColors.reset"
  | "settings.importExport"
  | "settings.importExport.description"
  | "settings.importExport.export"
  | "settings.importExport.import"
  | "settings.administration"
  | "settings.administration.panel"
  | "settings.help"
  | "settings.help.title"
  | "settings.help.description"
  | "settings.resetAll"
  | "settings.loggedIn"
  | "settings.signOut"
  | "settings.signingOut"
  // Common
  | "common.save"
  | "common.cancel"
  | "common.delete"
  | "common.edit"
  | "common.create"
  | "common.update"
  | "common.search"
  | "common.filter"
  | "common.loading"
  | "common.error"
  | "common.success"
  | "common.confirm"
  | "common.close"
  // Navigation
  | "nav.dashboard"
  | "nav.inventory"
  | "nav.budget"
  | "nav.settings"
  // Auth
  | "auth.login"
  | "auth.logout"
  | "auth.username"
  | "auth.password"
  | "auth.signIn"
  | "auth.signOut"
  | "auth.invalidCredentials"
  // Budget
  | "budget.title"
  | "budget.description"
  | "budget.totalBalance"
  | "budget.totalIncome"
  | "budget.totalExpenses"
  | "budget.netSavings"
  | "budget.netSavings.positive"
  | "budget.netSavings.negative"
  | "budget.accounts"
  | "budget.account"
  | "budget.categories"
  | "budget.transactions"
  | "budget.charts"
  | "budget.createAccount"
  | "budget.createCategory"
  | "budget.createSubCategory"
  | "budget.createTransaction"
  | "budget.editAccount"
  | "budget.editTransaction"
  | "budget.delete"
  | "budget.name"
  | "budget.amount"
  | "budget.description"
  | "budget.date"
  | "budget.category"
  | "budget.subCategory"
  | "budget.account"
  | "budget.type"
  | "budget.type.expense"
  | "budget.type.income"
  | "budget.filter.allAccounts"
  | "budget.filter.allCategories"
  | "budget.filter.dateRange"
  | "budget.filter.lastWeek"
  | "budget.filter.lastMonth"
  | "budget.filter.lastYear"
  | "budget.filter.allTime"
  | "budget.none"
  | "budget.optional"
  // Messages
  | "messages.accountCreated"
  | "messages.accountUpdated"
  | "messages.accountDeleted"
  | "messages.categoryCreated"
  | "messages.categoryDeleted"
  | "messages.subCategoryCreated"
  | "messages.subCategoryDeleted"
  | "messages.transactionCreated"
  | "messages.transactionUpdated"
  | "messages.transactionDeleted"
  | "messages.error"
  | "messages.loadFailed"
  | "messages.authRequired"
  | "messages.authRequired.description";

const translations: Record<Language, Record<TranslationKey, string>> = {
  en: {
    // Settings
    "settings.title": "Settings",
    "settings.description": "Customize the appearance and behavior of your inventory app.",
    "settings.account": "Account",
    "settings.appearance": "Appearance",
    "settings.theme": "Theme",
    "settings.theme.light": "Light",
    "settings.theme.dark": "Dark",
    "settings.theme.system": "Auto",
    "settings.uiSize": "UI Size",
    "settings.uiSize.small": "Small",
    "settings.uiSize.medium": "Medium",
    "settings.uiSize.large": "Large",
    "settings.language": "Language",
    "settings.language.english": "English",
    "settings.language.german": "Deutsch (German)",
    "settings.language.spanish": "Español (Spanish)",
    "settings.customColors": "Custom Theme Colors",
    "settings.customColors.description": "Enter colors in HSL format: H S% L% (e.g., \"220 90% 56%\")",
    "settings.customColors.primary": "Primary Color",
    "settings.customColors.accent": "Accent Color",
    "settings.customColors.background": "Background Color",
    "settings.customColors.apply": "Apply Colors",
    "settings.customColors.reset": "Reset",
    "settings.importExport": "Import / Export Data",
    "settings.importExport.description": "Export your inventory to a file or import items from a backup.",
    "settings.importExport.export": "Export Inventory",
    "settings.importExport.import": "Import Inventory",
    "settings.administration": "Administration",
    "settings.administration.panel": "Admin Panel",
    "settings.help": "Help & Support",
    "settings.help.title": "Need Help?",
    "settings.help.description": "If you have any questions or need assistance, please don't hesitate to reach out to me.",
    "settings.resetAll": "Reset All Settings",
    "settings.loggedIn": "Logged in",
    "settings.signOut": "Sign Out",
    "settings.signingOut": "Signing out...",
    // Common
    "common.save": "Save",
    "common.cancel": "Cancel",
    "common.delete": "Delete",
    "common.edit": "Edit",
    "common.create": "Create",
    "common.update": "Update",
    "common.search": "Search",
    "common.filter": "Filter",
    "common.loading": "Loading...",
    "common.error": "Error",
    "common.success": "Success",
    "common.confirm": "Confirm",
    "common.close": "Close",
    // Navigation
    "nav.dashboard": "Dashboard",
    "nav.inventory": "Inventory",
    "nav.budget": "Budget",
    "nav.settings": "Settings",
    // Auth
    "auth.login": "Login",
    "auth.logout": "Logout",
    "auth.username": "Username",
    "auth.password": "Password",
    "auth.signIn": "Sign In",
    "auth.signOut": "Sign Out",
    "auth.invalidCredentials": "Invalid username or password",
    // Budget
    "budget.title": "Budget Manager",
    "budget.description": "Track your finances and manage spending",
    "budget.totalBalance": "Total Balance",
    "budget.totalIncome": "Total Income",
    "budget.totalExpenses": "Total Expenses",
    "budget.netSavings": "Net Savings",
    "budget.netSavings.positive": "Positive cash flow",
    "budget.netSavings.negative": "Negative cash flow",
    "budget.accounts": "Accounts",
    "budget.account": "account",
    "budget.categories": "Categories",
    "budget.transactions": "Transactions",
    "budget.charts": "Charts",
    "budget.createAccount": "Create Account",
    "budget.createCategory": "Create Category",
    "budget.createSubCategory": "Create Sub-Category",
    "budget.createTransaction": "Create Transaction",
    "budget.editAccount": "Edit Account",
    "budget.editTransaction": "Edit Transaction",
    "budget.delete": "Delete",
    "budget.name": "Name",
    "budget.amount": "Amount",
    "budget.description": "Description",
    "budget.date": "Date",
    "budget.category": "Category",
    "budget.subCategory": "Sub-Category",
    "budget.account": "Account",
    "budget.type": "Type",
    "budget.type.expense": "Expense",
    "budget.type.income": "Income",
    "budget.filter.allAccounts": "All Accounts",
    "budget.filter.allCategories": "All Categories",
    "budget.filter.dateRange": "Date Range",
    "budget.filter.lastWeek": "Last Week",
    "budget.filter.lastMonth": "Last Month",
    "budget.filter.lastYear": "Last Year",
    "budget.filter.allTime": "All Time",
    "budget.none": "None",
    "budget.optional": "optional",
    // Messages
    "messages.accountCreated": "Account created successfully",
    "messages.accountUpdated": "Account updated successfully",
    "messages.accountDeleted": "Account deleted successfully",
    "messages.categoryCreated": "Category created successfully",
    "messages.categoryDeleted": "Category deleted successfully",
    "messages.subCategoryCreated": "Sub-category created successfully",
    "messages.subCategoryDeleted": "Sub-category deleted successfully",
    "messages.transactionCreated": "Transaction created successfully",
    "messages.transactionUpdated": "Transaction updated successfully",
    "messages.transactionDeleted": "Transaction deleted successfully",
    "messages.error": "Error",
    "messages.loadFailed": "Failed to load data",
    "messages.authRequired": "Authentication Required",
    "messages.authRequired.description": "Please log in to view and manage your budget.",
  },
  de: {
    // Settings
    "settings.title": "Einstellungen",
    "settings.description": "Passen Sie das Erscheinungsbild und Verhalten Ihrer Inventar-App an.",
    "settings.account": "Konto",
    "settings.appearance": "Erscheinungsbild",
    "settings.theme": "Design",
    "settings.theme.light": "Hell",
    "settings.theme.dark": "Dunkel",
    "settings.theme.system": "Automatisch",
    "settings.uiSize": "UI-Größe",
    "settings.uiSize.small": "Klein",
    "settings.uiSize.medium": "Mittel",
    "settings.uiSize.large": "Groß",
    "settings.language": "Sprache",
    "settings.language.english": "Englisch",
    "settings.language.german": "Deutsch",
    "settings.language.spanish": "Spanisch",
    "settings.customColors": "Benutzerdefinierte Designfarben",
    "settings.customColors.description": "Geben Sie Farben im HSL-Format ein: H S% L% (z.B. \"220 90% 56%\")",
    "settings.customColors.primary": "Primärfarbe",
    "settings.customColors.accent": "Akzentfarbe",
    "settings.customColors.background": "Hintergrundfarbe",
    "settings.customColors.apply": "Farben anwenden",
    "settings.customColors.reset": "Zurücksetzen",
    "settings.importExport": "Daten importieren / exportieren",
    "settings.importExport.description": "Exportieren Sie Ihr Inventar in eine Datei oder importieren Sie Artikel aus einem Backup.",
    "settings.importExport.export": "Inventar exportieren",
    "settings.importExport.import": "Inventar importieren",
    "settings.administration": "Verwaltung",
    "settings.administration.panel": "Admin-Panel",
    "settings.help": "Hilfe & Support",
    "settings.help.title": "Benötigen Sie Hilfe?",
    "settings.help.description": "Wenn Sie Fragen haben oder Hilfe benötigen, zögern Sie bitte nicht, mich zu kontaktieren.",
    "settings.resetAll": "Alle Einstellungen zurücksetzen",
    "settings.loggedIn": "Angemeldet",
    "settings.signOut": "Abmelden",
    "settings.signingOut": "Wird abgemeldet...",
    // Common
    "common.save": "Speichern",
    "common.cancel": "Abbrechen",
    "common.delete": "Löschen",
    "common.edit": "Bearbeiten",
    "common.create": "Erstellen",
    "common.update": "Aktualisieren",
    "common.search": "Suchen",
    "common.filter": "Filter",
    "common.loading": "Lädt...",
    "common.error": "Fehler",
    "common.success": "Erfolg",
    "common.confirm": "Bestätigen",
    "common.close": "Schließen",
    // Navigation
    "nav.dashboard": "Dashboard",
    "nav.inventory": "Inventar",
    "nav.budget": "Budget",
    "nav.settings": "Einstellungen",
    // Auth
    "auth.login": "Anmelden",
    "auth.logout": "Abmelden",
    "auth.username": "Benutzername",
    "auth.password": "Passwort",
    "auth.signIn": "Anmelden",
    "auth.signOut": "Abmelden",
    "auth.invalidCredentials": "Ungültiger Benutzername oder Passwort",
    // Budget
    "budget.title": "Budget-Manager",
    "budget.description": "Verfolgen Sie Ihre Finanzen und verwalten Sie Ausgaben",
    "budget.totalBalance": "Gesamtguthaben",
    "budget.totalIncome": "Gesamteinnahmen",
    "budget.totalExpenses": "Gesamtausgaben",
    "budget.netSavings": "Nettosparen",
    "budget.netSavings.positive": "Positiver Cashflow",
    "budget.netSavings.negative": "Negativer Cashflow",
    "budget.accounts": "Konten",
    "budget.account": "Konto",
    "budget.categories": "Kategorien",
    "budget.transactions": "Transaktionen",
    "budget.charts": "Diagramme",
    "budget.createAccount": "Konto erstellen",
    "budget.createCategory": "Kategorie erstellen",
    "budget.createSubCategory": "Unterkategorie erstellen",
    "budget.createTransaction": "Transaktion erstellen",
    "budget.editAccount": "Konto bearbeiten",
    "budget.editTransaction": "Transaktion bearbeiten",
    "budget.delete": "Löschen",
    "budget.name": "Name",
    "budget.amount": "Betrag",
    "budget.description": "Beschreibung",
    "budget.date": "Datum",
    "budget.category": "Kategorie",
    "budget.subCategory": "Unterkategorie",
    "budget.account": "Konto",
    "budget.type": "Typ",
    "budget.type.expense": "Ausgabe",
    "budget.type.income": "Einnahme",
    "budget.filter.allAccounts": "Alle Konten",
    "budget.filter.allCategories": "Alle Kategorien",
    "budget.filter.dateRange": "Datumsbereich",
    "budget.filter.lastWeek": "Letzte Woche",
    "budget.filter.lastMonth": "Letzter Monat",
    "budget.filter.lastYear": "Letztes Jahr",
    "budget.filter.allTime": "Gesamte Zeit",
    "budget.none": "Keine",
    "budget.optional": "optional",
    // Messages
    "messages.accountCreated": "Konto erfolgreich erstellt",
    "messages.accountUpdated": "Konto erfolgreich aktualisiert",
    "messages.accountDeleted": "Konto erfolgreich gelöscht",
    "messages.categoryCreated": "Kategorie erfolgreich erstellt",
    "messages.categoryDeleted": "Kategorie erfolgreich gelöscht",
    "messages.subCategoryCreated": "Unterkategorie erfolgreich erstellt",
    "messages.subCategoryDeleted": "Unterkategorie erfolgreich gelöscht",
    "messages.transactionCreated": "Transaktion erfolgreich erstellt",
    "messages.transactionUpdated": "Transaktion erfolgreich aktualisiert",
    "messages.transactionDeleted": "Transaktion erfolgreich gelöscht",
    "messages.error": "Fehler",
    "messages.loadFailed": "Daten konnten nicht geladen werden",
    "messages.authRequired": "Authentifizierung erforderlich",
    "messages.authRequired.description": "Bitte melden Sie sich an, um Ihr Budget anzuzeigen und zu verwalten.",
  },
  es: {
    // Settings
    "settings.title": "Configuración",
    "settings.description": "Personaliza la apariencia y el comportamiento de tu aplicación de inventario.",
    "settings.account": "Cuenta",
    "settings.appearance": "Apariencia",
    "settings.theme": "Tema",
    "settings.theme.light": "Claro",
    "settings.theme.dark": "Oscuro",
    "settings.theme.system": "Automático",
    "settings.uiSize": "Tamaño de UI",
    "settings.uiSize.small": "Pequeño",
    "settings.uiSize.medium": "Mediano",
    "settings.uiSize.large": "Grande",
    "settings.language": "Idioma",
    "settings.language.english": "Inglés",
    "settings.language.german": "Alemán",
    "settings.language.spanish": "Español",
    "settings.customColors": "Colores de Tema Personalizados",
    "settings.customColors.description": "Ingrese colores en formato HSL: H S% L% (ej., \"220 90% 56%\")",
    "settings.customColors.primary": "Color Primario",
    "settings.customColors.accent": "Color de Acento",
    "settings.customColors.background": "Color de Fondo",
    "settings.customColors.apply": "Aplicar Colores",
    "settings.customColors.reset": "Restablecer",
    "settings.importExport": "Importar / Exportar Datos",
    "settings.importExport.description": "Exporta tu inventario a un archivo o importa artículos desde una copia de seguridad.",
    "settings.importExport.export": "Exportar Inventario",
    "settings.importExport.import": "Importar Inventario",
    "settings.administration": "Administración",
    "settings.administration.panel": "Panel de Administración",
    "settings.help": "Ayuda y Soporte",
    "settings.help.title": "¿Necesitas Ayuda?",
    "settings.help.description": "Si tienes alguna pregunta o necesitas asistencia, no dudes en contactarme.",
    "settings.resetAll": "Restablecer Todas las Configuraciones",
    "settings.loggedIn": "Conectado",
    "settings.signOut": "Cerrar Sesión",
    "settings.signingOut": "Cerrando sesión...",
    // Common
    "common.save": "Guardar",
    "common.cancel": "Cancelar",
    "common.delete": "Eliminar",
    "common.edit": "Editar",
    "common.create": "Crear",
    "common.update": "Actualizar",
    "common.search": "Buscar",
    "common.filter": "Filtrar",
    "common.loading": "Cargando...",
    "common.error": "Error",
    "common.success": "Éxito",
    "common.confirm": "Confirmar",
    "common.close": "Cerrar",
    // Navigation
    "nav.dashboard": "Panel",
    "nav.inventory": "Inventario",
    "nav.budget": "Presupuesto",
    "nav.settings": "Configuración",
    // Auth
    "auth.login": "Iniciar Sesión",
    "auth.logout": "Cerrar Sesión",
    "auth.username": "Nombre de Usuario",
    "auth.password": "Contraseña",
    "auth.signIn": "Iniciar Sesión",
    "auth.signOut": "Cerrar Sesión",
    "auth.invalidCredentials": "Nombre de usuario o contraseña inválidos",
    // Budget
    "budget.title": "Administrador de Presupuesto",
    "budget.description": "Rastrea tus finanzas y gestiona gastos",
    "budget.totalBalance": "Balance Total",
    "budget.totalIncome": "Ingresos Totales",
    "budget.totalExpenses": "Gastos Totales",
    "budget.netSavings": "Ahorros Netos",
    "budget.netSavings.positive": "Flujo de efectivo positivo",
    "budget.netSavings.negative": "Flujo de efectivo negativo",
    "budget.accounts": "Cuentas",
    "budget.account": "cuenta",
    "budget.categories": "Categorías",
    "budget.transactions": "Transacciones",
    "budget.charts": "Gráficos",
    "budget.createAccount": "Crear Cuenta",
    "budget.createCategory": "Crear Categoría",
    "budget.createSubCategory": "Crear Subcategoría",
    "budget.createTransaction": "Crear Transacción",
    "budget.editAccount": "Editar Cuenta",
    "budget.editTransaction": "Editar Transacción",
    "budget.delete": "Eliminar",
    "budget.name": "Nombre",
    "budget.amount": "Cantidad",
    "budget.description": "Descripción",
    "budget.date": "Fecha",
    "budget.category": "Categoría",
    "budget.subCategory": "Subcategoría",
    "budget.account": "Cuenta",
    "budget.type": "Tipo",
    "budget.type.expense": "Gasto",
    "budget.type.income": "Ingreso",
    "budget.filter.allAccounts": "Todas las Cuentas",
    "budget.filter.allCategories": "Todas las Categorías",
    "budget.filter.dateRange": "Rango de Fechas",
    "budget.filter.lastWeek": "Última Semana",
    "budget.filter.lastMonth": "Último Mes",
    "budget.filter.lastYear": "Último Año",
    "budget.filter.allTime": "Todo el Tiempo",
    "budget.none": "Ninguno",
    "budget.optional": "opcional",
    // Messages
    "messages.accountCreated": "Cuenta creada exitosamente",
    "messages.accountUpdated": "Cuenta actualizada exitosamente",
    "messages.accountDeleted": "Cuenta eliminada exitosamente",
    "messages.categoryCreated": "Categoría creada exitosamente",
    "messages.categoryDeleted": "Categoría eliminada exitosamente",
    "messages.subCategoryCreated": "Subcategoría creada exitosamente",
    "messages.subCategoryDeleted": "Subcategoría eliminada exitosamente",
    "messages.transactionCreated": "Transacción creada exitosamente",
    "messages.transactionUpdated": "Transacción actualizada exitosamente",
    "messages.transactionDeleted": "Transacción eliminada exitosamente",
    "messages.error": "Error",
    "messages.loadFailed": "Error al cargar los datos",
    "messages.authRequired": "Autenticación Requerida",
    "messages.authRequired.description": "Por favor inicia sesión para ver y gestionar tu presupuesto.",
  },
};

export function getTranslation(language: Language, key: TranslationKey): string {
  return translations[language]?.[key] || translations.en[key] || key;
}

export function useTranslation(language: Language) {
  return (key: TranslationKey) => getTranslation(language, key);
}
