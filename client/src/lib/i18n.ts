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
  | "settings.uiStyle"
  | "settings.uiStyle.default"
  | "settings.uiStyle.notebook"
  | "settings.uiStyle.liquidglass"
  | "settings.uiStyle.amberDrift"
  | "settings.uiStyle.frostedSilence"
  | "settings.uiStyle.petalBloom"
  | "settings.uiStyle.solarWave"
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
  | "auth.appTitle"
  | "auth.createAccountDescription"
  | "auth.signInDescription"
  | "auth.continueWithGoogle"
  | "auth.signingIn"
  | "auth.orContinueWith"
  | "auth.enterUsername"
  | "auth.enterPassword"
  | "auth.confirmPassword"
  | "auth.confirmPasswordPlaceholder"
  | "auth.usernameCaseSensitive"
  | "auth.passwordRequirements"
  | "auth.creatingAccount"
  | "auth.accountCreated"
  | "auth.accountCreatedDescription"
  | "auth.welcome"
  | "auth.welcomeDescription"
  | "auth.signUpFailed"
  | "auth.loginFailed"
  | "auth.couldNotCreateAccount"
  | "auth.googleSignInFailed"
  | "auth.noAuthorizationCode"
  | "auth.couldNotSignInWithGoogle"
  | "auth.alreadyHaveAccount"
  | "auth.dontHaveAccount"
  | "auth.createAccount"
  | "auth.missingFields"
  | "auth.pleaseEnterBoth"
  | "auth.passwordsDontMatch"
  | "auth.makeSurePasswordsMatch"
  | "auth.passwordTooShort"
  | "auth.passwordMustBeSixChars"
  | "auth.weakPassword"
  | "auth.passwordMustContainLetterAndNumber"
  | "auth.successfullySignedInAs"
  // Inventory/Dashboard
  | "inventory.title"
  | "inventory.description"
  | "inventory.addNewItem"
  | "inventory.totalItems"
  | "inventory.totalQuantity"
  | "inventory.uniqueCategories"
  | "inventory.searchPlaceholder"
  | "inventory.noItemsYet"
  | "inventory.noItemsMatchFilters"
  | "inventory.addYourFirstItem"
  | "inventory.noItemsFound"
  | "inventory.tryAdjustingSearch"
  | "inventory.tableId"
  | "inventory.tableName"
  | "inventory.tableTags"
  | "inventory.tableQuantity"
  | "inventory.tableDelete"
  | "inventory.itemNamePlaceholder"
  | "inventory.addDescriptionPlaceholder"
  | "inventory.deleteConfirmTitle"
  | "inventory.deleteConfirmDescription"
  | "inventory.deleteConfirmDescriptionWithName"
  | "inventory.deleting"
  | "inventory.loading"
  | "inventory.loadFailed"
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
  | "budget.descriptionLabel"
  | "budget.date"
  | "budget.category"
  | "budget.subCategory"
  | "budget.accountLabel"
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
  | "messages.authRequired.description"
  | "messages.authenticationError"
  | "messages.failedCreateAccount"
  | "messages.failedUpdateAccount"
  | "messages.failedDeleteAccount"
  | "messages.failedCreateCategory"
  | "messages.failedDeleteCategory"
  | "messages.failedCreateSubCategory"
  | "messages.failedDeleteSubCategory"
  | "messages.failedCreateTransaction"
  | "messages.failedUpdateTransaction"
  | "messages.failedDeleteTransaction"
  | "budget.addTransaction"
  | "budget.add"
  | "budget.editTransaction"
  | "budget.createTransaction"
  | "budget.updateTransactionDetails"
  | "budget.recordNewTransaction"
  | "budget.selectAccount"
  | "budget.createAccountFirst"
  | "budget.amountPlaceholder"
  | "budget.descriptionPlaceholder"
  | "budget.selectCategoryOptional"
  | "budget.selectSubCategoryOptional"
  | "budget.updateTransaction"
  | "budget.createTransactionButton"
  | "budget.searchTransactions"
  | "budget.allAccounts"
  | "budget.noTransactionsYet"
  | "budget.updateAccountInfo"
  | "budget.addNewAccountDescription"
  | "budget.accountNamePlaceholder"
  | "budget.balancePlaceholder"
  | "budget.updateBalanceDescription"
  | "budget.startingBalanceDescription"
  | "budget.createFirstAccount"
  | "budget.categoryNamePlaceholder"
  | "budget.pressEnterToCreate"
  | "budget.selectCategory"
  | "budget.subCategoryNamePlaceholder"
  | "budget.createCategoryFirst"
  | "budget.deleteConfirmTitle"
  | "budget.deleteAccountConfirm"
  | "budget.deleteCategoryConfirm"
  | "budget.deleteSubCategoryConfirm"
  | "budget.deleteTransactionConfirm";

const translations: Record<Language, Record<TranslationKey, string>> = {
  en: {
    // Settings
    "settings.title": "Settings",
    "settings.description": "Customize the appearance and behavior of your tools.",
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
    "settings.uiStyle": "UI Style",
    "settings.uiStyle.default": "Default",
    "settings.uiStyle.notebook": "Notebook",
    "settings.uiStyle.liquidglass": "Liquid Glass",
    "settings.uiStyle.amberDrift": "Fall - Amber Drift",
    "settings.uiStyle.frostedSilence": "Winter - Frosted Silence",
    "settings.uiStyle.petalBloom": "Spring - Petal Bloom",
    "settings.uiStyle.solarWave": "Summer - Solar Wave",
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
    "auth.appTitle": "Tools",
    "auth.createAccountDescription": "Create your account to get started",
    "auth.signInDescription": "Sign in to access your tools",
    "auth.continueWithGoogle": "Continue with Google",
    "auth.signingIn": "Signing in...",
    "auth.orContinueWith": "Or continue with",
    "auth.enterUsername": "Enter your username",
    "auth.enterPassword": "Enter your password",
    "auth.confirmPassword": "Confirm Password",
    "auth.confirmPasswordPlaceholder": "Confirm your password",
    "auth.usernameCaseSensitive": "Note: Usernames are case-sensitive.",
    "auth.passwordRequirements": "Must be at least 6 characters with a letter and a number.",
    "auth.creatingAccount": "Creating account...",
    "auth.accountCreated": "Account Created!",
    "auth.accountCreatedDescription": "Your account has been created and you're now logged in.",
    "auth.welcome": "Welcome!",
    "auth.welcomeDescription": "You have successfully logged in.",
    "auth.signUpFailed": "Sign Up Failed",
    "auth.loginFailed": "Login Failed",
    "auth.couldNotCreateAccount": "Could not create account.",
    "auth.googleSignInFailed": "Google Sign In Failed",
    "auth.noAuthorizationCode": "No authorization code received.",
    "auth.couldNotSignInWithGoogle": "Could not sign in with Google.",
    "auth.alreadyHaveAccount": "Already have an account? Sign in",
    "auth.dontHaveAccount": "Don't have an account? Sign up",
    "auth.createAccount": "Create Account",
    "auth.missingFields": "Missing Fields",
    "auth.pleaseEnterBoth": "Please enter both username and password.",
    "auth.passwordsDontMatch": "Passwords Don't Match",
    "auth.makeSurePasswordsMatch": "Please make sure your passwords match.",
    "auth.passwordTooShort": "Password Too Short",
    "auth.passwordMustBeSixChars": "Password must be at least 6 characters.",
    "auth.weakPassword": "Weak Password",
    "auth.passwordMustContainLetterAndNumber": "Password must contain at least one letter and one number.",
    "auth.successfullySignedInAs": "Successfully signed in as",
    // Inventory/Dashboard
    "inventory.title": "Inventory",
    "inventory.description": "Manage your assets and track quantities.",
    "inventory.addNewItem": "Add New Item",
    "inventory.totalItems": "Total Items",
    "inventory.totalQuantity": "Total Quantity",
    "inventory.uniqueCategories": "Unique Categories",
    "inventory.searchPlaceholder": "Search by name, ID, or tags...",
    "inventory.noItemsYet": "No items yet. Add your first item to get started!",
    "inventory.noItemsMatchFilters": "No items match your filters.",
    "inventory.addYourFirstItem": "Add your first item",
    "inventory.noItemsFound": "No items found",
    "inventory.tryAdjustingSearch": "Try adjusting your search or add a new item.",
    "inventory.tableId": "ID / SKU",
    "inventory.tableName": "Name",
    "inventory.tableTags": "Tags",
    "inventory.tableQuantity": "Quantity",
    "inventory.tableDelete": "Delete",
    "inventory.itemNamePlaceholder": "Item name",
    "inventory.addDescriptionPlaceholder": "Add description...",
    "inventory.deleteConfirmTitle": "Are you absolutely sure?",
    "inventory.deleteConfirmDescription": "This action cannot be undone. This will permanently delete",
    "inventory.deleteConfirmDescriptionWithName": "and remove it from your inventory.",
    "inventory.deleting": "Deleting...",
    "inventory.loading": "Loading inventory...",
    "inventory.loadFailed": "Failed to load items. Please try again.",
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
    "budget.descriptionLabel": "Description",
    "budget.date": "Date",
    "budget.category": "Category",
    "budget.subCategory": "Sub-Category",
    "budget.accountLabel": "Account",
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
    "messages.authenticationError": "Authentication Error",
    "messages.failedCreateAccount": "Failed to create account",
    "messages.failedUpdateAccount": "Failed to update account",
    "messages.failedDeleteAccount": "Failed to delete account",
    "messages.failedCreateCategory": "Failed to create category",
    "messages.failedDeleteCategory": "Failed to delete category",
    "messages.failedCreateSubCategory": "Failed to create sub-category",
    "messages.failedDeleteSubCategory": "Failed to delete sub-category",
    "messages.failedCreateTransaction": "Failed to create transaction",
    "messages.failedUpdateTransaction": "Failed to update transaction",
    "messages.failedDeleteTransaction": "Failed to delete transaction",
    "budget.addTransaction": "Add Transaction",
    "budget.add": "Add",
    "budget.updateTransactionDetails": "Update transaction details",
    "budget.recordNewTransaction": "Record a new transaction",
    "budget.selectAccount": "Select account",
    "budget.createAccountFirst": "Create an account first",
    "budget.amountPlaceholder": "0.00",
    "budget.descriptionPlaceholder": "e.g., Grocery shopping, Salary",
    "budget.selectCategoryOptional": "Select category (optional)",
    "budget.selectSubCategoryOptional": "Select sub-category (optional)",
    "budget.updateTransaction": "Update",
    "budget.createTransactionButton": "Create",
    "budget.searchTransactions": "Search transactions...",
    "budget.allAccounts": "All Accounts",
    "budget.noTransactionsYet": "No transactions yet. Create your first transaction to get started.",
    "budget.updateAccountInfo": "Update account information",
    "budget.addNewAccountDescription": "Add a new financial account to track balances",
    "budget.accountNamePlaceholder": "e.g., Checking Account, Savings",
    "budget.balancePlaceholder": "0.00",
    "budget.updateBalanceDescription": "Update the current balance. Transactions will adjust this automatically.",
    "budget.startingBalanceDescription": "Starting balance for this account",
    "budget.createFirstAccount": "Create your first account to start tracking finances",
    "budget.categoryNamePlaceholder": "e.g., Food, Transport, Entertainment",
    "budget.pressEnterToCreate": "Press Enter to create quickly",
    "budget.selectCategory": "Select category",
    "budget.subCategoryNamePlaceholder": "e.g., Groceries, Restaurants, Gas",
    "budget.createCategoryFirst": "Create a category first",
    "budget.deleteConfirmTitle": "Are you sure?",
    "budget.deleteAccountConfirm": "This will permanently delete this account and all associated transactions. This action cannot be undone.",
    "budget.deleteCategoryConfirm": "This will permanently delete this category and all associated sub-categories. Transactions will remain but will be uncategorized. This action cannot be undone.",
    "budget.deleteSubCategoryConfirm": "This will permanently delete this sub-category. Transactions will remain but will lose their sub-category. This action cannot be undone.",
    "budget.deleteTransactionConfirm": "This will permanently delete this transaction and update the account balance. This action cannot be undone.",
  },
  de: {
    // Settings
    "settings.title": "Einstellungen",
    "settings.description": "Passen Sie Aussehen und Funktionsweise Ihrer Tools an.",
    "settings.account": "Konto",
    "settings.appearance": "Darstellung",
    "settings.theme": "Design",
    "settings.theme.light": "Hell",
    "settings.theme.dark": "Dunkel",
    "settings.theme.system": "Automatisch",
    "settings.uiSize": "Anzeigegröße",
    "settings.uiSize.small": "Klein",
    "settings.uiSize.medium": "Mittel",
    "settings.uiSize.large": "Groß",
    "settings.language": "Sprache",
    "settings.language.english": "Englisch",
    "settings.language.german": "Deutsch",
    "settings.language.spanish": "Spanisch",
    "settings.customColors": "Individuelle Farbeinstellungen",
    "settings.customColors.description": "Geben Sie Farben im HSL-Format ein: H S% L% (z. B. \"220 90% 56%\")",
    "settings.customColors.primary": "Primärfarbe",
    "settings.customColors.accent": "Akzentfarbe",
    "settings.customColors.background": "Hintergrundfarbe",
    "settings.customColors.apply": "Farben anwenden",
    "settings.customColors.reset": "Zurücksetzen",
    "settings.importExport": "Daten importieren/exportieren",
    "settings.importExport.description": "Exportieren Sie Ihr Inventar in eine Datei oder importieren Sie Artikel aus einer Sicherungskopie.",
    "settings.importExport.export": "Inventar exportieren",
    "settings.importExport.import": "Inventar importieren",
    "settings.administration": "Verwaltung",
    "settings.administration.panel": "Administrationsbereich",
    "settings.help": "Hilfe & Support",
    "settings.help.title": "Benötigen Sie Hilfe?",
    "settings.help.description": "Falls Sie Fragen haben oder Unterstützung benötigen, kontaktieren Sie mich gerne.",
    "settings.resetAll": "Alle Einstellungen zurücksetzen",
    "settings.loggedIn": "Angemeldet",
    "settings.signOut": "Abmelden",
    "settings.signingOut": "Abmeldung läuft...",
    "settings.uiStyle": "UI-Stil",
    "settings.uiStyle.default": "Standard",
    "settings.uiStyle.notebook": "Notizbuch",
    "settings.uiStyle.liquidglass": "Flüssigglas",
    "settings.uiStyle.amberDrift": "Herbst - Bernstein Drift",
    "settings.uiStyle.frostedSilence": "Winter - Frostige Stille",
    "settings.uiStyle.petalBloom": "Frühling - Blütenblätter",
    "settings.uiStyle.solarWave": "Sommer - Sonnenwelle",
    // Common
    "common.save": "Speichern",
    "common.cancel": "Abbrechen",
    "common.delete": "Löschen",
    "common.edit": "Bearbeiten",
    "common.create": "Erstellen",
    "common.update": "Aktualisieren",
    "common.search": "Suchen",
    "common.filter": "Filtern",
    "common.loading": "Wird geladen...",
    "common.error": "Fehler",
    "common.success": "Erfolgreich",
    "common.confirm": "Bestätigen",
    "common.close": "Schließen",
    // Navigation
    "nav.dashboard": "Übersicht",
    "nav.inventory": "Inventar",
    "nav.budget": "Haushaltsbuch",
    "nav.settings": "Einstellungen",
    // Auth
    "auth.login": "Anmelden",
    "auth.logout": "Abmelden",
    "auth.username": "Benutzername",
    "auth.password": "Passwort",
    "auth.signIn": "Anmelden",
    "auth.signOut": "Abmelden",
    "auth.invalidCredentials": "Benutzername oder Passwort ungültig",
    "auth.appTitle": "Tools",
    "auth.createAccountDescription": "Erstellen Sie Ihr Konto, um zu beginnen",
    "auth.signInDescription": "Melden Sie sich an, um auf Ihre Tools zuzugreifen",
    "auth.continueWithGoogle": "Mit Google fortfahren",
    "auth.signingIn": "Anmeldung läuft...",
    "auth.orContinueWith": "Oder fortfahren mit",
    "auth.enterUsername": "Benutzername eingeben",
    "auth.enterPassword": "Passwort eingeben",
    "auth.confirmPassword": "Passwort bestätigen",
    "auth.confirmPasswordPlaceholder": "Passwort bestätigen",
    "auth.usernameCaseSensitive": "Hinweis: Benutzernamen sind groß-/kleinschreibungsabhängig.",
    "auth.passwordRequirements": "Muss mindestens 6 Zeichen lang sein und einen Buchstaben sowie eine Zahl enthalten.",
    "auth.creatingAccount": "Konto wird erstellt...",
    "auth.accountCreated": "Konto erstellt!",
    "auth.accountCreatedDescription": "Ihr Konto wurde erstellt und Sie sind jetzt angemeldet.",
    "auth.welcome": "Willkommen!",
    "auth.welcomeDescription": "Sie haben sich erfolgreich angemeldet.",
    "auth.signUpFailed": "Registrierung fehlgeschlagen",
    "auth.loginFailed": "Anmeldung fehlgeschlagen",
    "auth.couldNotCreateAccount": "Konto konnte nicht erstellt werden.",
    "auth.googleSignInFailed": "Google-Anmeldung fehlgeschlagen",
    "auth.noAuthorizationCode": "Kein Autorisierungscode erhalten.",
    "auth.couldNotSignInWithGoogle": "Anmeldung mit Google nicht möglich.",
    "auth.alreadyHaveAccount": "Bereits ein Konto? Anmelden",
    "auth.dontHaveAccount": "Noch kein Konto? Registrieren",
    "auth.createAccount": "Konto erstellen",
    "auth.missingFields": "Fehlende Felder",
    "auth.pleaseEnterBoth": "Bitte geben Sie sowohl Benutzername als auch Passwort ein.",
    "auth.passwordsDontMatch": "Passwörter stimmen nicht überein",
    "auth.makeSurePasswordsMatch": "Bitte stellen Sie sicher, dass die Passwörter übereinstimmen.",
    "auth.passwordTooShort": "Passwort zu kurz",
    "auth.passwordMustBeSixChars": "Passwort muss mindestens 6 Zeichen lang sein.",
    "auth.weakPassword": "Schwaches Passwort",
    "auth.passwordMustContainLetterAndNumber": "Passwort muss mindestens einen Buchstaben und eine Zahl enthalten.",
    "auth.successfullySignedInAs": "Erfolgreich angemeldet als",
    // Inventory/Dashboard
    "inventory.title": "Inventar",
    "inventory.description": "Verwalten Sie Ihre Assets und verfolgen Sie Mengen.",
    "inventory.addNewItem": "Neuen Artikel hinzufügen",
    "inventory.totalItems": "Gesamtartikel",
    "inventory.totalQuantity": "Gesamtmenge",
    "inventory.uniqueCategories": "Eindeutige Kategorien",
    "inventory.searchPlaceholder": "Nach Name, ID oder Tags suchen...",
    "inventory.noItemsYet": "Noch keine Artikel vorhanden. Fügen Sie Ihren ersten Artikel hinzu, um zu beginnen!",
    "inventory.noItemsMatchFilters": "Keine Artikel entsprechen Ihren Filtern.",
    "inventory.addYourFirstItem": "Fügen Sie Ihren ersten Artikel hinzu",
    "inventory.noItemsFound": "Keine Artikel gefunden",
    "inventory.tryAdjustingSearch": "Versuchen Sie, Ihre Suche anzupassen oder einen neuen Artikel hinzuzufügen.",
    "inventory.tableId": "ID / SKU",
    "inventory.tableName": "Name",
    "inventory.tableTags": "Tags",
    "inventory.tableQuantity": "Menge",
    "inventory.tableDelete": "Löschen",
    "inventory.itemNamePlaceholder": "Artikelname",
    "inventory.addDescriptionPlaceholder": "Beschreibung hinzufügen...",
    "inventory.deleteConfirmTitle": "Sind Sie sich absolut sicher?",
    "inventory.deleteConfirmDescription": "Diese Aktion kann nicht rückgängig gemacht werden. Dies löscht dauerhaft",
    "inventory.deleteConfirmDescriptionWithName": "und entfernt es aus Ihrem Inventar.",
    "inventory.deleting": "Wird gelöscht...",
    "inventory.loading": "Inventar wird geladen...",
    "inventory.loadFailed": "Artikel konnten nicht geladen werden. Bitte versuchen Sie es erneut.",
    // Budget
    "budget.title": "Haushaltsbuch",
    "budget.description": "Behalten Sie Ihre Finanzen im Überblick und verwalten Sie Ihre Ausgaben",
    "budget.totalBalance": "Gesamtguthaben",
    "budget.totalIncome": "Gesamteinnahmen",
    "budget.totalExpenses": "Gesamtausgaben",
    "budget.netSavings": "Nettoersparnis",
    "budget.netSavings.positive": "Überschuss",
    "budget.netSavings.negative": "Defizit",
    "budget.accounts": "Konten",
    "budget.account": "Konto",
    "budget.categories": "Kategorien",
    "budget.transactions": "Buchungen",
    "budget.charts": "Diagramme",
    "budget.createAccount": "Konto anlegen",
    "budget.createCategory": "Kategorie anlegen",
    "budget.createSubCategory": "Unterkategorie anlegen",
    "budget.createTransaction": "Buchung erfassen",
    "budget.editAccount": "Konto bearbeiten",
    "budget.editTransaction": "Buchung bearbeiten",
    "budget.delete": "Löschen",
    "budget.name": "Bezeichnung",
    "budget.amount": "Betrag",
    "budget.descriptionLabel": "Beschreibung",
    "budget.date": "Datum",
    "budget.category": "Kategorie",
    "budget.subCategory": "Unterkategorie",
    "budget.accountLabel": "Konto",
    "budget.type": "Art",
    "budget.type.expense": "Ausgabe",
    "budget.type.income": "Einnahme",
    "budget.filter.allAccounts": "Alle Konten",
    "budget.filter.allCategories": "Alle Kategorien",
    "budget.filter.dateRange": "Zeitraum",
    "budget.filter.lastWeek": "Letzte Woche",
    "budget.filter.lastMonth": "Letzter Monat",
    "budget.filter.lastYear": "Letztes Jahr",
    "budget.filter.allTime": "Gesamter Zeitraum",
    "budget.none": "Keine Auswahl",
    "budget.optional": "optional",
    // Messages
    "messages.accountCreated": "Konto wurde erfolgreich angelegt",
    "messages.accountUpdated": "Konto wurde erfolgreich aktualisiert",
    "messages.accountDeleted": "Konto wurde erfolgreich gelöscht",
    "messages.categoryCreated": "Kategorie wurde erfolgreich angelegt",
    "messages.categoryDeleted": "Kategorie wurde erfolgreich gelöscht",
    "messages.subCategoryCreated": "Unterkategorie wurde erfolgreich angelegt",
    "messages.subCategoryDeleted": "Unterkategorie wurde erfolgreich gelöscht",
    "messages.transactionCreated": "Buchung wurde erfolgreich erfasst",
    "messages.transactionUpdated": "Buchung wurde erfolgreich aktualisiert",
    "messages.transactionDeleted": "Buchung wurde erfolgreich gelöscht",
    "messages.error": "Fehler",
    "messages.loadFailed": "Daten konnten nicht geladen werden",
    "messages.authRequired": "Anmeldung erforderlich",
    "messages.authRequired.description": "Bitte melden Sie sich an, um Ihr Haushaltsbuch anzeigen und verwalten zu können.",
    "messages.authenticationError": "Authentifizierungsfehler",
    "messages.failedCreateAccount": "Konto konnte nicht angelegt werden",
    "messages.failedUpdateAccount": "Konto konnte nicht aktualisiert werden",
    "messages.failedDeleteAccount": "Konto konnte nicht gelöscht werden",
    "messages.failedCreateCategory": "Kategorie konnte nicht angelegt werden",
    "messages.failedDeleteCategory": "Kategorie konnte nicht gelöscht werden",
    "messages.failedCreateSubCategory": "Unterkategorie konnte nicht angelegt werden",
    "messages.failedDeleteSubCategory": "Unterkategorie konnte nicht gelöscht werden",
    "messages.failedCreateTransaction": "Buchung konnte nicht erfasst werden",
    "messages.failedUpdateTransaction": "Buchung konnte nicht aktualisiert werden",
    "messages.failedDeleteTransaction": "Buchung konnte nicht gelöscht werden",
    "budget.addTransaction": "Buchung hinzufügen",
    "budget.add": "Hinzufügen",
    "budget.updateTransactionDetails": "Buchungsdetails aktualisieren",
    "budget.recordNewTransaction": "Neue Buchung erfassen",
    "budget.selectAccount": "Konto auswählen",
    "budget.createAccountFirst": "Bitte legen Sie zuerst ein Konto an",
    "budget.amountPlaceholder": "0,00",
    "budget.descriptionPlaceholder": "z. B. Lebensmitteleinkauf, Gehalt",
    "budget.selectCategoryOptional": "Kategorie auswählen (optional)",
    "budget.selectSubCategoryOptional": "Unterkategorie auswählen (optional)",
    "budget.updateTransaction": "Aktualisieren",
    "budget.createTransactionButton": "Erstellen",
    "budget.searchTransactions": "Buchungen durchsuchen...",
    "budget.allAccounts": "Alle Konten",
    "budget.noTransactionsYet": "Noch keine Buchungen vorhanden. Erfassen Sie Ihre erste Buchung, um zu beginnen.",
    "budget.updateAccountInfo": "Kontoinformationen aktualisieren",
    "budget.addNewAccountDescription": "Neues Finanzkonto hinzufügen, um Guthaben zu verfolgen",
    "budget.accountNamePlaceholder": "z. B. Girokonto, Sparkonto",
    "budget.balancePlaceholder": "0,00",
    "budget.updateBalanceDescription": "Aktuelles Guthaben aktualisieren. Buchungen passen dies automatisch an.",
    "budget.startingBalanceDescription": "Anfangsguthaben für dieses Konto",
    "budget.createFirstAccount": "Legen Sie Ihr erstes Konto an, um mit der Finanzverfolgung zu beginnen",
    "budget.categoryNamePlaceholder": "z. B. Essen, Transport, Unterhaltung",
    "budget.pressEnterToCreate": "Eingabetaste drücken, um schnell zu erstellen",
    "budget.selectCategory": "Kategorie auswählen",
    "budget.subCategoryNamePlaceholder": "z. B. Lebensmittel, Restaurants, Treibstoff",
    "budget.createCategoryFirst": "Bitte legen Sie zuerst eine Kategorie an",
    "budget.deleteConfirmTitle": "Sind Sie sicher?",
    "budget.deleteAccountConfirm": "Dieses Konto wird dauerhaft gelöscht, einschließlich aller zugehörigen Buchungen. Diese Aktion kann nicht rückgängig gemacht werden.",
    "budget.deleteCategoryConfirm": "Diese Kategorie wird dauerhaft gelöscht, einschließlich aller zugehörigen Unterkategorien. Buchungen bleiben erhalten, werden aber kategorielos. Diese Aktion kann nicht rückgängig gemacht werden.",
    "budget.deleteSubCategoryConfirm": "Diese Unterkategorie wird dauerhaft gelöscht. Buchungen bleiben erhalten, verlieren aber ihre Unterkategorie. Diese Aktion kann nicht rückgängig gemacht werden.",
    "budget.deleteTransactionConfirm": "Diese Buchung wird dauerhaft gelöscht und das Kontoguthaben wird aktualisiert. Diese Aktion kann nicht rückgängig gemacht werden.",
  },
  es: {
    // Settings
    "settings.title": "Configuración",
    "settings.description": "Personaliza la apariencia y el comportamiento de tus herramientas.",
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
    "settings.uiStyle": "Estilo de UI",
    "settings.uiStyle.default": "Predeterminado",
    "settings.uiStyle.notebook": "Cuaderno",
    "settings.uiStyle.liquidglass": "Vidrio Líquido",
    "settings.uiStyle.amberDrift": "Otoño - Deriva Ámbar",
    "settings.uiStyle.frostedSilence": "Invierno - Silencio Escarchado",
    "settings.uiStyle.petalBloom": "Primavera - Flor de Pétalos",
    "settings.uiStyle.solarWave": "Verano - Onda Solar",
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
    "auth.appTitle": "Herramientas",
    "auth.createAccountDescription": "Crea tu cuenta para comenzar",
    "auth.signInDescription": "Inicia sesión para acceder a tus herramientas",
    "auth.continueWithGoogle": "Continuar con Google",
    "auth.signingIn": "Iniciando sesión...",
    "auth.orContinueWith": "O continuar con",
    "auth.enterUsername": "Ingresa tu nombre de usuario",
    "auth.enterPassword": "Ingresa tu contraseña",
    "auth.confirmPassword": "Confirmar Contraseña",
    "auth.confirmPasswordPlaceholder": "Confirma tu contraseña",
    "auth.usernameCaseSensitive": "Nota: Los nombres de usuario distinguen entre mayúsculas y minúsculas.",
    "auth.passwordRequirements": "Debe tener al menos 6 caracteres con una letra y un número.",
    "auth.creatingAccount": "Creando cuenta...",
    "auth.accountCreated": "¡Cuenta Creada!",
    "auth.accountCreatedDescription": "Tu cuenta ha sido creada y ahora estás conectado.",
    "auth.welcome": "¡Bienvenido!",
    "auth.welcomeDescription": "Has iniciado sesión exitosamente.",
    "auth.signUpFailed": "Registro Fallido",
    "auth.loginFailed": "Inicio de Sesión Fallido",
    "auth.couldNotCreateAccount": "No se pudo crear la cuenta.",
    "auth.googleSignInFailed": "Inicio de Sesión con Google Fallido",
    "auth.noAuthorizationCode": "No se recibió código de autorización.",
    "auth.couldNotSignInWithGoogle": "No se pudo iniciar sesión con Google.",
    "auth.alreadyHaveAccount": "¿Ya tienes una cuenta? Inicia sesión",
    "auth.dontHaveAccount": "¿No tienes una cuenta? Regístrate",
    "auth.createAccount": "Crear Cuenta",
    "auth.missingFields": "Campos Faltantes",
    "auth.pleaseEnterBoth": "Por favor ingresa tanto el nombre de usuario como la contraseña.",
    "auth.passwordsDontMatch": "Las Contraseñas No Coinciden",
    "auth.makeSurePasswordsMatch": "Por favor asegúrate de que las contraseñas coincidan.",
    "auth.passwordTooShort": "Contraseña Demasiado Corta",
    "auth.passwordMustBeSixChars": "La contraseña debe tener al menos 6 caracteres.",
    "auth.weakPassword": "Contraseña Débil",
    "auth.passwordMustContainLetterAndNumber": "La contraseña debe contener al menos una letra y un número.",
    "auth.successfullySignedInAs": "Inicio de sesión exitoso como",
    // Inventory/Dashboard
    "inventory.title": "Inventario",
    "inventory.description": "Gestiona tus activos y rastrea cantidades.",
    "inventory.addNewItem": "Agregar Nuevo Artículo",
    "inventory.totalItems": "Total de Artículos",
    "inventory.totalQuantity": "Cantidad Total",
    "inventory.uniqueCategories": "Categorías Únicas",
    "inventory.searchPlaceholder": "Buscar por nombre, ID o etiquetas...",
    "inventory.noItemsYet": "Aún no hay artículos. ¡Agrega tu primer artículo para comenzar!",
    "inventory.noItemsMatchFilters": "Ningún artículo coincide con tus filtros.",
    "inventory.addYourFirstItem": "Agrega tu primer artículo",
    "inventory.noItemsFound": "No se encontraron artículos",
    "inventory.tryAdjustingSearch": "Intenta ajustar tu búsqueda o agrega un nuevo artículo.",
    "inventory.tableId": "ID / SKU",
    "inventory.tableName": "Nombre",
    "inventory.tableTags": "Etiquetas",
    "inventory.tableQuantity": "Cantidad",
    "inventory.tableDelete": "Eliminar",
    "inventory.itemNamePlaceholder": "Nombre del artículo",
    "inventory.addDescriptionPlaceholder": "Agregar descripción...",
    "inventory.deleteConfirmTitle": "¿Estás absolutamente seguro?",
    "inventory.deleteConfirmDescription": "Esta acción no se puede deshacer. Esto eliminará permanentemente",
    "inventory.deleteConfirmDescriptionWithName": "y lo eliminará de tu inventario.",
    "inventory.deleting": "Eliminando...",
    "inventory.loading": "Cargando inventario...",
    "inventory.loadFailed": "Error al cargar artículos. Por favor intenta de nuevo.",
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
    "budget.descriptionLabel": "Descripción",
    "budget.date": "Fecha",
    "budget.category": "Categoría",
    "budget.subCategory": "Subcategoría",
    "budget.accountLabel": "Cuenta",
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
    "messages.authenticationError": "Error de Autenticación",
    "messages.failedCreateAccount": "Error al crear cuenta",
    "messages.failedUpdateAccount": "Error al actualizar cuenta",
    "messages.failedDeleteAccount": "Error al eliminar cuenta",
    "messages.failedCreateCategory": "Error al crear categoría",
    "messages.failedDeleteCategory": "Error al eliminar categoría",
    "messages.failedCreateSubCategory": "Error al crear subcategoría",
    "messages.failedDeleteSubCategory": "Error al eliminar subcategoría",
    "messages.failedCreateTransaction": "Error al crear transacción",
    "messages.failedUpdateTransaction": "Error al actualizar transacción",
    "messages.failedDeleteTransaction": "Error al eliminar transacción",
    "budget.addTransaction": "Agregar Transacción",
    "budget.add": "Agregar",
    "budget.updateTransactionDetails": "Actualizar detalles de transacción",
    "budget.recordNewTransaction": "Registrar una nueva transacción",
    "budget.selectAccount": "Seleccionar cuenta",
    "budget.createAccountFirst": "Crea una cuenta primero",
    "budget.amountPlaceholder": "0.00",
    "budget.descriptionPlaceholder": "ej., Compras de supermercado, Salario",
    "budget.selectCategoryOptional": "Seleccionar categoría (opcional)",
    "budget.selectSubCategoryOptional": "Seleccionar subcategoría (opcional)",
    "budget.updateTransaction": "Actualizar",
    "budget.createTransactionButton": "Crear",
    "budget.searchTransactions": "Buscar transacciones...",
    "budget.allAccounts": "Todas las Cuentas",
    "budget.noTransactionsYet": "Aún no hay transacciones. Crea tu primera transacción para comenzar.",
    "budget.updateAccountInfo": "Actualizar información de cuenta",
    "budget.addNewAccountDescription": "Agregar una nueva cuenta financiera para rastrear balances",
    "budget.accountNamePlaceholder": "ej., Cuenta Corriente, Ahorros",
    "budget.balancePlaceholder": "0.00",
    "budget.updateBalanceDescription": "Actualizar el balance actual. Las transacciones ajustarán esto automáticamente.",
    "budget.startingBalanceDescription": "Balance inicial para esta cuenta",
    "budget.createFirstAccount": "Crea tu primera cuenta para comenzar a rastrear finanzas",
    "budget.categoryNamePlaceholder": "ej., Comida, Transporte, Entretenimiento",
    "budget.pressEnterToCreate": "Presiona Enter para crear rápidamente",
    "budget.selectCategory": "Seleccionar categoría",
    "budget.subCategoryNamePlaceholder": "ej., Comestibles, Restaurantes, Combustible",
    "budget.createCategoryFirst": "Crea una categoría primero",
    "budget.deleteConfirmTitle": "¿Estás seguro?",
    "budget.deleteAccountConfirm": "Esto eliminará permanentemente esta cuenta y todas las transacciones asociadas. Esta acción no se puede deshacer.",
    "budget.deleteCategoryConfirm": "Esto eliminará permanentemente esta categoría y todas las subcategorías asociadas. Las transacciones permanecerán pero quedarán sin categoría. Esta acción no se puede deshacer.",
    "budget.deleteSubCategoryConfirm": "Esto eliminará permanentemente esta subcategoría. Las transacciones permanecerán pero perderán su subcategoría. Esta acción no se puede deshacer.",
    "budget.deleteTransactionConfirm": "Esto eliminará permanentemente esta transacción y actualizará el balance de la cuenta. Esta acción no se puede deshacer.",
  },
};

/**
 * Get all translation keys (for validation)
 */
export function getAllTranslationKeys(): TranslationKey[] {
  return Object.keys(translations.en) as TranslationKey[];
}

/**
 * Check for missing translations across all languages
 * Returns a map of language -> missing keys
 */
export function findMissingTranslations(): Map<Language, TranslationKey[]> {
  const missing = new Map<Language, TranslationKey[]>();
  const allKeys = getAllTranslationKeys();
  const languages: Language[] = ['en', 'de', 'es'];

  for (const lang of languages) {
    const langMissing: TranslationKey[] = [];
    for (const key of allKeys) {
      if (!translations[lang]?.[key] || translations[lang][key].trim() === '') {
        langMissing.push(key);
      }
    }
    if (langMissing.length > 0) {
      missing.set(lang, langMissing);
    }
  }

  return missing;
}

/**
 * Validate that all languages have all keys
 * Logs warnings in development mode
 */
export function validateTranslations(enableWarnings = true): boolean {
  const missing = findMissingTranslations();
  const isValid = missing.size === 0;

  if (!isValid && enableWarnings && typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
    console.group('⚠️ Translation Validation: Missing keys detected');
    missing.forEach((keys, lang) => {
      console.warn(`  ${lang.toUpperCase()}: Missing ${keys.length} key(s)`);
      console.warn(`    Keys:`, keys);
    });
    console.warn('  Run validateTranslations() to see details.');
    console.groupEnd();
  }

  return isValid;
}

/**
 * Get translation with fallback chain and development warnings
 */
export function getTranslation(language: Language, key: TranslationKey): string {
  // Try requested language first
  if (translations[language]?.[key]) {
    return translations[language][key];
  }

  // Fallback to English
  if (translations.en?.[key]) {
    if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
      console.warn(`⚠️ Missing translation for "${key}" in "${language}", using English fallback`);
    }
    return translations.en[key];
  }

  // Last resort: return the key itself
  if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
    console.error(`❌ Missing translation for "${key}" in all languages, using key as fallback`);
  }
  return key;
}

/**
 * Get translation statistics
 */
export function getTranslationStats(): {
  totalKeys: number;
  coverage: Record<Language, { count: number; percentage: number }>;
  missing: Record<Language, TranslationKey[]>;
} {
  const allKeys = getAllTranslationKeys();
  const languages: Language[] = ['en', 'de', 'es'];
  const stats = {
    totalKeys: allKeys.length,
    coverage: {} as Record<Language, { count: number; percentage: number }>,
    missing: {} as Record<Language, TranslationKey[]>,
  };

  for (const lang of languages) {
    const langKeys = allKeys.filter(key => translations[lang]?.[key] && translations[lang][key].trim() !== '');
    const missingKeys = allKeys.filter(key => !translations[lang]?.[key] || translations[lang][key].trim() === '');
    
    stats.coverage[lang] = {
      count: langKeys.length,
      percentage: Math.round((langKeys.length / allKeys.length) * 100),
    };
    stats.missing[lang] = missingKeys;
  }

  return stats;
}

export function useTranslation(language: Language) {
  return (key: TranslationKey) => getTranslation(language, key);
}

// Auto-validate translations in development mode on module load
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  // Run validation after a short delay to allow all modules to load
  setTimeout(() => {
    validateTranslations(true);
  }, 1000);
}
