import { useState, useEffect, useRef } from "react";
import { usePreferences, type ThemeMode, type UIScale, type UIStyle } from "@/contexts/PreferencesContext";
import { useAuth } from "@/contexts/AuthContext";
import { useFeaturePermissions } from "@/contexts/FeaturePermissionsContext";
import { useToolSettings } from "@/contexts/ToolSettingsContext";
import { useItems, useCreateItem } from "@/hooks/use-items";
import { useToast } from "@/hooks/use-toast";
import { usePageContext } from "@/hooks/use-page-context";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Settings, Sun, Moon, Monitor, RotateCcw, Download, Upload, FileJson, FileSpreadsheet, LogOut, User, Mail, HelpCircle, Shield, Languages, Gamepad2, Book, Palette, Film, ExternalLink } from "lucide-react";
import "./SettingsPanel.css";
import { getUIStyleDisplayName, getAllUIStyles } from "@/lib/ui-styles/factory";
import { useLocation } from "wouter";
import { Switch } from "@/components/ui/switch";
import { apiRequest } from "@/lib/queryClient";
import type { GameType, Account, Category, SubCategory, Transaction } from "@shared/schema";

export function SettingsPanel() {
  const {
    themeMode,
    uiScale,
    language,
    uiStyle,
    customColors,
    transitionsEnabled,
    notebookPreferences,
    setThemeMode,
    setUIScale,
    setLanguage,
    setUIStyle,
    setCustomColors,
    setTransitionsEnabled,
    setNotebookPreferences,
    resetToDefaults,
    t,
  } = usePreferences();

  const { user, logout } = useAuth();
  const { hasPermission } = useFeaturePermissions();
  const { data: items } = useItems();
  const createItem = useCreateItem();
  const { toast } = useToast();
  const { getSetting, setSetting } = useToolSettings();
  const [, setLocation] = useLocation();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  
  // Theme Inspector state (admin only)
  const [themeInspectorEnabled, setThemeInspectorEnabled] = useState(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('theme-inspector-enabled');
      return stored === 'true';
    }
    return false;
  });
  const pageContext = usePageContext();
  
  // Budget import/export state
  const budgetFileInputRef = useRef<HTMLInputElement>(null);
  const [budgetImportFormat, setBudgetImportFormat] = useState<"json" | "csv">("json");
  const [budgetImportMerge, setBudgetImportMerge] = useState(false);

  // Games hint settings
  const globalHintsEnabled = getSetting<boolean>('games', 'hintsEnabled', false);
  const gameHints = getSetting<Record<string, boolean>>('games', 'hints', {
    wordle: false,
    crossword: false,
    wordsearch: false,
    sudoku: false,
    mathpuzzle: false,
    memorygame: false,
  });
  
  const gameTypes: Array<{ id: GameType; name: string }> = [
    { id: 'wordle', name: 'Wordle' },
    { id: 'crossword', name: 'Crossword' },
    { id: 'wordsearch', name: 'Word Search' },
    { id: 'sudoku', name: 'Sudoku' },
    { id: 'mathpuzzle', name: 'Math Puzzle' },
    { id: 'memorygame', name: 'Memory Game' },
  ];

  const handleToggleGlobalHints = async (enabled: boolean) => {
    await setSetting('games', 'hintsEnabled', enabled);
    toast({
      title: enabled ? "Hints Enabled" : "Hints Disabled",
      description: `Hints are now ${enabled ? 'enabled' : 'disabled'} for all games.`,
    });
  };

  const handleToggleGameHints = async (gameType: GameType, enabled: boolean) => {
    const updatedHints = { ...gameHints, [gameType]: enabled };
    await setSetting('games', 'hints', updatedHints);
    toast({
      title: enabled ? "Hints Enabled" : "Hints Disabled",
      description: `Hints are now ${enabled ? 'enabled' : 'disabled'} for ${gameTypes.find(g => g.id === gameType)?.name || gameType}.`,
    });
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      toast({
        title: "Logged out",
        description: "You have been signed out successfully.",
      });
    } catch (err) {
      toast({
        title: "Logout failed",
        description: "An error occurred while logging out.",
        variant: "destructive",
      });
    } finally {
      setIsLoggingOut(false);
    }
  };
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importFormat, setImportFormat] = useState<"json" | "csv">("json");

  const [localColors, setLocalColors] = useState({
    primary: customColors?.primary || "",
    accent: customColors?.accent || "",
    background: customColors?.background || "",
  });

  useEffect(() => {
    setLocalColors({
      primary: customColors?.primary || "",
      accent: customColors?.accent || "",
      background: customColors?.background || "",
    });
  }, [customColors]);

  const handleApplyColors = () => {
    const validPrimary = isValidHSL(localColors.primary) ? localColors.primary.trim() : "";
    const validAccent = isValidHSL(localColors.accent) ? localColors.accent.trim() : "";
    const validBackground = isValidHSL(localColors.background) ? localColors.background.trim() : "";
    
    const hasValidColors = validPrimary || validAccent || validBackground;
    if (hasValidColors) {
      setCustomColors({
        primary: validPrimary,
        accent: validAccent,
        background: validBackground,
      });
    } else {
      setCustomColors(null);
    }
  };

  const handleResetColors = () => {
    setLocalColors({ primary: "", accent: "", background: "" });
    setCustomColors(null);
  };

  const isValidHSL = (value: string) => {
    if (!value) return true;
    const hslPattern = /^\d{1,3}\s+\d{1,3}%\s+\d{1,3}%$/;
    return hslPattern.test(value.trim());
  };

  const exportToJSON = () => {
    if (!items || items.length === 0) {
      toast({ title: "No data", description: "No items to export.", variant: "destructive" });
      return;
    }
    
    const exportData = items.map(item => ({
      userAssignedId: item.userAssignedId,
      name: item.name,
      description: item.description || "",
      tags: item.tags || [],
      quantity: item.quantity,
    }));
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `inventory-export-${new Date().toISOString().split("T")[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    toast({ title: "Export complete", description: `Exported ${items.length} items to JSON.` });
  };

  const exportToCSV = () => {
    if (!items || items.length === 0) {
      toast({ title: "No data", description: "No items to export.", variant: "destructive" });
      return;
    }
    
    const headers = ["userAssignedId", "name", "description", "tags", "quantity"];
    const csvRows = [headers.join(",")];
    
    items.forEach(item => {
      const row = [
        escapeCSV(item.userAssignedId),
        escapeCSV(item.name),
        escapeCSV(item.description || ""),
        escapeCSV((item.tags || []).join(";")),
        String(item.quantity),
      ];
      csvRows.push(row.join(","));
    });
    
    const blob = new Blob([csvRows.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `inventory-export-${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    toast({ title: "Export complete", description: `Exported ${items.length} items to CSV.` });
  };

  const escapeCSV = (value: string) => {
    if (value.includes(",") || value.includes('"') || value.includes("\n")) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  };

  const handleImportClick = (format: "json" | "csv") => {
    setImportFormat(format);
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    try {
      const text = await file.text();
      let importedItems: Array<{
        userAssignedId: string;
        name: string;
        description?: string;
        tags?: string[];
        quantity: number;
      }> = [];
      
      if (importFormat === "json") {
        importedItems = JSON.parse(text);
        if (!Array.isArray(importedItems)) {
          throw new Error("Invalid JSON format. Expected an array of items.");
        }
      } else {
        const lines = text.split("\n").filter(line => line.trim());
        if (lines.length < 2) {
          throw new Error("CSV file must have headers and at least one data row.");
        }
        
        const headers = parseCSVLine(lines[0]);
        const idxId = headers.findIndex(h => h.toLowerCase().includes("id") || h.toLowerCase().includes("sku"));
        const idxName = headers.findIndex(h => h.toLowerCase().includes("name"));
        const idxDesc = headers.findIndex(h => h.toLowerCase().includes("desc"));
        const idxTags = headers.findIndex(h => h.toLowerCase().includes("tag"));
        const idxQty = headers.findIndex(h => h.toLowerCase().includes("quant") || h.toLowerCase().includes("qty"));
        
        for (let i = 1; i < lines.length; i++) {
          const values = parseCSVLine(lines[i]);
          if (values.length === 0) continue;
          
          importedItems.push({
            userAssignedId: idxId >= 0 ? values[idxId] || `IMPORT-${i}` : `IMPORT-${i}`,
            name: idxName >= 0 ? values[idxName] || "Unnamed Item" : values[0] || "Unnamed Item",
            description: idxDesc >= 0 ? values[idxDesc] : "",
            tags: idxTags >= 0 && values[idxTags] ? values[idxTags].split(";").map(t => t.trim()).filter(Boolean) : [],
            quantity: idxQty >= 0 ? parseInt(values[idxQty]) || 0 : 0,
          });
        }
      }
      
      let successCount = 0;
      for (const item of importedItems) {
        try {
          await createItem.mutateAsync({
            userAssignedId: item.userAssignedId,
            name: item.name,
            description: item.description || "",
            tags: item.tags || [],
            quantity: item.quantity || 0,
          });
          successCount++;
        } catch (err) {
          console.error("Failed to import item:", item.name, err);
        }
      }
      
      toast({
        title: "Import complete",
        description: `Successfully imported ${successCount} of ${importedItems.length} items.`,
      });
    } catch (err) {
      toast({
        title: "Import failed",
        description: err instanceof Error ? err.message : "Failed to parse file.",
        variant: "destructive",
      });
    }
    
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const parseCSVLine = (line: string): string[] => {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === "," && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result;
  };

  // Budget export functions
  const handleBudgetExportJSON = async () => {
    try {
      const res = await apiRequest("GET", "/api/finance/export");
      if (!res.ok) throw new Error("Export failed");
      const data = await res.json();
      
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `budget-export-${new Date().toISOString().split("T")[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      toast({ 
        title: "Export Complete", 
        description: "Budget data exported successfully to JSON" 
      });
    } catch (error: any) {
      toast({
        title: "Export Failed",
        description: error?.message || "Failed to export budget data",
        variant: "destructive",
      });
    }
  };

  const handleBudgetExportCSV = async () => {
    try {
      const res = await apiRequest("GET", "/api/finance/export");
      if (!res.ok) throw new Error("Export failed");
      const data = await res.json();
      
      // Export transactions as CSV
      if (data.transactions && data.transactions.length > 0) {
        const headers = ["Date", "Account", "Amount", "Description", "Category", "SubCategory", "Type"];
        const rows = [headers.join(",")];
        
        data.transactions.forEach((trans: Transaction) => {
          const account = data.accounts?.find((a: Account) => a.id === trans.accountId);
          const category = trans.categoryId ? data.categories?.find((c: Category) => c.id === trans.categoryId) : null;
          const subCategory = trans.subCategoryId ? data.subCategories?.find((s: SubCategory) => s.id === trans.subCategoryId) : null;
          const type = trans.amount >= 0 ? "Income" : "Expense";
          
          const row = [
            trans.date,
            account?.name || "",
            Math.abs(trans.amount).toFixed(2),
            `"${(trans.description || "").replace(/"/g, '""')}"`,
            category?.name || "",
            subCategory?.name || "",
            type,
          ];
          rows.push(row.join(","));
        });
        
        const csvContent = rows.join("\n");
        const blob = new Blob([csvContent], { type: "text/csv" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `budget-transactions-${new Date().toISOString().split("T")[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        toast({ 
          title: "Export Complete", 
          description: `Exported ${data.transactions.length} transactions to CSV` 
        });
      } else {
        toast({
          title: "No Data",
          description: "No transactions to export",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      toast({
        title: "Export Failed",
        description: error?.message || "Failed to export budget data",
        variant: "destructive",
      });
    }
  };

  const handleBudgetImportJSON = async (file: File) => {
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      
      if (!data.accounts && !data.categories && !data.transactions) {
        throw new Error("Invalid JSON format. Expected budget data.");
      }
      
      const res = await apiRequest("POST", "/api/finance/import", {
        accounts: data.accounts || [],
        categories: data.categories || [],
        subCategories: data.subCategories || [],
        transactions: data.transactions || [],
        recurringTransactions: data.recurringTransactions || [],
        merge: budgetImportMerge,
      });
      
      if (!res.ok) throw new Error("Import failed");
      const result = await res.json();
      
      toast({
        title: "Import Complete",
        description: `Imported ${result.imported.accounts} accounts, ${result.imported.categories} categories, ${result.imported.transactions} transactions`,
      });
      
      // Refresh the page to show updated data
      window.location.reload();
    } catch (error: any) {
      toast({
        title: "Import Failed",
        description: error?.message || "Failed to import budget data",
        variant: "destructive",
      });
    }
  };

  const handleBudgetImportCSV = async (file: File) => {
    try {
      const text = await file.text();
      const lines = text.split("\n").filter(line => line.trim());
      if (lines.length < 2) {
        throw new Error("CSV file must have headers and at least one data row");
      }
      
      const headers = parseCSVLine(lines[0]).map(h => h.trim().toLowerCase());
      const dateIdx = headers.findIndex(h => h.includes("date"));
      const accountIdx = headers.findIndex(h => h.includes("account"));
      const amountIdx = headers.findIndex(h => h.includes("amount"));
      const descIdx = headers.findIndex(h => h.includes("description") || h.includes("desc"));
      const categoryIdx = headers.findIndex(h => h.includes("category") && !h.includes("sub"));
      const subCategoryIdx = headers.findIndex(h => h.includes("subcategory") || h.includes("sub-category"));
      const typeIdx = headers.findIndex(h => h.includes("type"));
      
      if (dateIdx === -1 || amountIdx === -1 || descIdx === -1) {
        throw new Error("CSV must contain Date, Amount, and Description columns");
      }
      
      // Get existing accounts and categories for matching
      const [accountsRes, categoriesRes, subCategoriesRes] = await Promise.all([
        apiRequest("GET", "/api/finance/accounts"),
        apiRequest("GET", "/api/finance/categories"),
        apiRequest("GET", "/api/finance/sub-categories"),
      ]);
      
      const existingAccounts: Account[] = await accountsRes.json();
      const existingCategories: Category[] = await categoriesRes.json();
      const existingSubCategories: SubCategory[] = await subCategoriesRes.json();
      
      if (existingAccounts.length === 0) {
        throw new Error("Please create at least one account before importing transactions");
      }
      
      let successCount = 0;
      let errorCount = 0;
      
      for (let i = 1; i < lines.length; i++) {
        try {
          const values = parseCSVLine(lines[i]);
          if (values.length === 0) continue;
          
          const date = values[dateIdx]?.trim();
          const accountName = values[accountIdx]?.trim() || "";
          const amountStr = values[amountIdx]?.trim();
          const description = values[descIdx]?.replace(/^"|"$/g, "").replace(/""/g, '"') || "";
          const categoryName = values[categoryIdx]?.trim();
          const subCategoryName = values[subCategoryIdx]?.trim();
          const type = values[typeIdx]?.trim().toLowerCase() || "expense";
          
          if (!date || !amountStr || !description) {
            errorCount++;
            continue;
          }
          
          const amount = parseFloat(amountStr);
          if (isNaN(amount) || amount <= 0) {
            errorCount++;
            continue;
          }
          
          // Find account by name, or use first account
          const account = accountName 
            ? existingAccounts.find(a => a.name.toLowerCase() === accountName.toLowerCase())
            : existingAccounts[0];
          
          if (!account) {
            errorCount++;
            continue;
          }
          
          // Find or create category
          let categoryId: number | null = null;
          let subCategoryId: number | null = null;
          
          if (categoryName) {
            let category = existingCategories.find(c => c.name.toLowerCase() === categoryName.toLowerCase());
            
            if (!category && budgetImportMerge) {
              // Create category if merge mode
              try {
                const res = await apiRequest("POST", "/api/finance/categories", {
                  name: categoryName,
                  type: type === "income" ? "income" : "expense",
                });
                const newCategory = await res.json();
                if (newCategory) {
                  category = newCategory as Category;
                  existingCategories.push(category);
                }
              } catch (err) {
                console.error("Failed to create category:", err);
              }
            }
            
            if (category) {
              categoryId = category.id;
              
              // Find or create subcategory
              if (subCategoryName) {
                let subCategory = existingSubCategories.find(
                  s => s.name.toLowerCase() === subCategoryName.toLowerCase() && s.categoryId === category.id
                );
                
                if (!subCategory && budgetImportMerge && categoryId) {
                  try {
                    const res = await apiRequest("POST", "/api/finance/sub-categories", {
                      categoryId,
                      name: subCategoryName,
                    });
                    const newSubCategory = await res.json();
                    if (newSubCategory) {
                      subCategory = newSubCategory as SubCategory;
                      existingSubCategories.push(subCategory);
                    }
                  } catch (err) {
                    console.error("Failed to create subcategory:", err);
                  }
                }
                
                if (subCategory) {
                  subCategoryId = subCategory.id;
                }
              }
            }
          }
          
          const finalAmount = type === "income" ? Math.abs(amount) : -Math.abs(amount);
          
          await apiRequest("POST", "/api/finance/transactions", {
            accountId: account.id,
            amount: finalAmount,
            description,
            categoryId,
            subCategoryId,
            date,
          });
          
          successCount++;
        } catch (err) {
          console.error(`Failed to import transaction on line ${i + 1}:`, err);
          errorCount++;
        }
      }
      
      toast({
        title: "Import Complete",
        description: `Imported ${successCount} transaction(s)${errorCount > 0 ? `, ${errorCount} failed` : ''}`,
      });
      
      // Refresh the page to show updated data
      window.location.reload();
    } catch (error: any) {
      toast({
        title: "Import Failed",
        description: error?.message || "Failed to import CSV file",
        variant: "destructive",
      });
    }
  };

  const handleBudgetFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    if (budgetImportFormat === "json") {
      await handleBudgetImportJSON(file);
    } else {
      await handleBudgetImportCSV(file);
    }
    
    if (budgetFileInputRef.current) {
      budgetFileInputRef.current.value = "";
    }
  };

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" data-testid="button-settings">
          <Settings style={{ height: "1.25rem", width: "1.25rem" }} />
        </Button>
      </SheetTrigger>
      <SheetContent style={{ width: "340px", overflowY: "auto" }}>
        <SheetHeader>
          <SheetTitle style={{ fontSize: "1.25rem", fontFamily: "var(--font-display)" }}>{t("settings.title")}</SheetTitle>
          <SheetDescription>
            {t("settings.description")}
          </SheetDescription>
        </SheetHeader>

        <div className="settings-panel__content">
          <div className="settings-panel__section">
            <h3 className="settings-panel__section-heading">
              {t("settings.account")}
            </h3>
            <div className="settings-panel__account-row">
              <div className="settings-panel__account-info">
                <div className="settings-panel__avatar">
                  <User className="settings-panel__avatar-icon" />
                </div>
                <div>
                  <p className="settings-panel__username" data-testid="text-username">{user?.username || "Unknown"}</p>
                  <p className="settings-panel__logged-in-label">{t("settings.loggedIn")}</p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleLogout}
                disabled={isLoggingOut}
                data-testid="button-logout"
              >
                <LogOut style={{ height: "1rem", width: "1rem", marginRight: "0.5rem" }} />
                {isLoggingOut ? t("settings.signingOut") : t("settings.signOut")}
              </Button>
            </div>
          </div>

          <Separator />

          <div className="settings-panel__section">
            <h3 className="settings-panel__section-heading">
              {t("settings.appearance")}
            </h3>

            <div className="settings-panel__field">
              <Label htmlFor="theme-select">{t("settings.theme")}</Label>
              <div className="settings-panel__theme-buttons">
                <Button
                  variant={themeMode === "light" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setThemeMode("light")}
                  data-testid="button-theme-light"
                  className="settings-panel__theme-btn"
                >
                  <Sun style={{ height: "1rem", width: "1rem", marginRight: "0.5rem" }} />
                  {t("settings.theme.light")}
                </Button>
                <Button
                  variant={themeMode === "dark" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setThemeMode("dark")}
                  data-testid="button-theme-dark"
                  className="settings-panel__theme-btn"
                >
                  <Moon style={{ height: "1rem", width: "1rem", marginRight: "0.5rem" }} />
                  {t("settings.theme.dark")}
                </Button>
                <Button
                  variant={themeMode === "system" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setThemeMode("system")}
                  data-testid="button-theme-system"
                  className="settings-panel__theme-btn"
                >
                  <Monitor style={{ height: "1rem", width: "1rem", marginRight: "0.5rem" }} />
                  {t("settings.theme.system")}
                </Button>
              </div>
            </div>

            <div className="settings-panel__field">
              <Label htmlFor="ui-style">{t("settings.uiStyle") || "UI Style"}</Label>
              <Select
                value={uiStyle}
                onValueChange={(value) => setUIStyle(value as import("@/contexts/PreferencesContext").UIStyle)}
              >
                <SelectTrigger id="ui-style" data-testid="select-ui-style">
                  <SelectValue placeholder="Select UI Style" />
                </SelectTrigger>
                <SelectContent>
                  {getAllUIStyles().map((style) => (
                    <SelectItem key={style} value={style}>
                      {getUIStyleDisplayName(style)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Notebook Theme Settings - Only visible when notebook theme is active and user has permission */}
            {uiStyle === "notebook" && hasPermission("feature:notebookPreferences") && (
              <div className="settings-panel__subsection">
                <div className="settings-panel__field">
                  <Label className="settings-panel__subsection-heading">Notebook Theme Options</Label>
                  <p className="settings-panel__section-desc">
                    Customize the notebook paper appearance
                  </p>
                </div>

                <div className="settings-panel__section">
                  {/* Paper Grain Toggle */}
                  <div className="settings-panel__toggle-row">
                    <div className="settings-panel__toggle-label-group">
                      <Label htmlFor="notebook-grain">Paper Grain</Label>
                      <p className="settings-panel__toggle-sub">
                        Add subtle paper texture
                      </p>
                    </div>
                    <Switch
                      id="notebook-grain"
                      checked={notebookPreferences.grain}
                      onCheckedChange={(checked) => {
                        setNotebookPreferences({
                          ...notebookPreferences,
                          grain: checked,
                        });
                      }}
                    />
                  </div>

                  {/* Lines Type Selector */}
                  <div className="settings-panel__field">
                    <Label htmlFor="notebook-lines">Paper Lines</Label>
                    <Select
                      value={notebookPreferences.lines}
                      onValueChange={(value: 'ruled' | 'dotted' | 'none') => {
                        setNotebookPreferences({
                          ...notebookPreferences,
                          lines: value,
                        });
                      }}
                    >
                      <SelectTrigger id="notebook-lines">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ruled">Ruled Lines</SelectItem>
                        <SelectItem value="dotted">Dotted Grid</SelectItem>
                        <SelectItem value="none">None</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Margin Line Toggle */}
                  <div className="settings-panel__toggle-row">
                    <div className="settings-panel__toggle-label-group">
                      <Label htmlFor="notebook-margin">Margin Line</Label>
                      <p className="settings-panel__toggle-sub">
                        Show vertical margin line
                      </p>
                    </div>
                    <Switch
                      id="notebook-margin"
                      checked={notebookPreferences.margin}
                      onCheckedChange={(checked) => {
                        setNotebookPreferences({
                          ...notebookPreferences,
                          margin: checked,
                        });
                      }}
                    />
                  </div>

                  {/* Sticky Notes Toggle */}
                  <div className="settings-panel__toggle-row">
                    <div className="settings-panel__toggle-label-group">
                      <Label htmlFor="notebook-sticky-notes">Sticky Notes</Label>
                      <p className="settings-panel__toggle-sub">
                        Make tool cards look like sticky notes
                      </p>
                    </div>
                    <Switch
                      id="notebook-sticky-notes"
                      checked={notebookPreferences.stickyNotes}
                      onCheckedChange={(checked) => {
                        setNotebookPreferences({
                          ...notebookPreferences,
                          stickyNotes: checked,
                        });
                      }}
                    />
                  </div>
                </div>
              </div>
            )}

            {hasPermission("feature:transitions") && (
              <div className="settings-panel__field">
                <div className="settings-panel__toggle-row">
                  <div className="settings-panel__toggle-label-group">
                    <Label htmlFor="transitions-enabled">Page Transitions</Label>
                    <p className="settings-panel__toggle-sub">Enable smooth page transitions</p>
                  </div>
                  <Switch
                    id="transitions-enabled"
                    checked={transitionsEnabled}
                    onCheckedChange={(checked) => setTransitionsEnabled(checked)}
                  />
                </div>
              </div>
            )}

            {/* Theme Inspector Toggle - Admin Only, gated by permission */}
            {(user?.role === "admin" || user?.username === "dev") && hasPermission("feature:themeInspector") && (
              <div className="settings-panel__subsection">
                <div className="settings-panel__toggle-row">
                  <div className="settings-panel__toggle-label-group">
                    <Label htmlFor="theme-inspector-enabled" className="settings-panel__shield-label">
                      <Shield style={{ height: "1rem", width: "1rem" }} />
                      Theme Inspector
                    </Label>
                    <p className="settings-panel__toggle-sub">Debug theme settings and styles (admin only)</p>
                  </div>
                  <Switch
                    id="theme-inspector-enabled"
                    checked={themeInspectorEnabled}
                    onCheckedChange={(checked) => {
                      setThemeInspectorEnabled(checked);
                      localStorage.setItem('theme-inspector-enabled', checked.toString());
                      // Notify parent component via event or context
                      window.dispatchEvent(new CustomEvent('theme-inspector-toggle', { detail: checked }));
                    }}
                  />
                </div>
              </div>
            )}


            <div className="settings-panel__field">
              <Label htmlFor="ui-scale">{t("settings.uiSize")}</Label>
              <Select
                value={uiScale}
                onValueChange={(value) => setUIScale(value as UIScale)}
              >
                <SelectTrigger id="ui-scale" data-testid="select-ui-scale">
                  <SelectValue placeholder={t("settings.uiSize")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="small" data-testid="option-scale-small">{t("settings.uiSize.small")}</SelectItem>
                  <SelectItem value="medium" data-testid="option-scale-medium">{t("settings.uiSize.medium")}</SelectItem>
                  <SelectItem value="large" data-testid="option-scale-large">{t("settings.uiSize.large")}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="settings-panel__field">
              <Label htmlFor="language-select">{t("settings.language")}</Label>
              <Select
                value={language}
                onValueChange={(value) => setLanguage(value as "en" | "de" | "es")}
              >
                <SelectTrigger id="language-select">
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <Languages style={{ height: "1rem", width: "1rem" }} />
                    <SelectValue placeholder={t("settings.language")} />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="en">{t("settings.language.english")}</SelectItem>
                  <SelectItem value="de">{t("settings.language.german")}</SelectItem>
                  <SelectItem value="es">{t("settings.language.spanish")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Separator />

          {hasPermission("feature:customColors") && (
          <div className="settings-panel__section">
            <h3 className="settings-panel__section-heading">
              {t("settings.customColors")}
            </h3>
            <p className="settings-panel__section-desc">
              {t("settings.customColors.description")}
            </p>

            <div className="settings-panel__section">
              <div className="settings-panel__color-field">
                <Label htmlFor="primary-color">{t("settings.customColors.primary")}</Label>
                <div className="settings-panel__color-input-row">
                  <Input
                    id="primary-color"
                    placeholder="220 90% 56%"
                    value={localColors.primary}
                    onChange={(e) =>
                      setLocalColors((prev) => ({ ...prev, primary: e.target.value }))
                    }
                    data-testid="input-color-primary"
                    className={!isValidHSL(localColors.primary) ? "border-destructive" : ""}
                  />
                  {localColors.primary && isValidHSL(localColors.primary) && (
                    <div
                      className="settings-panel__color-swatch"
                      style={{ backgroundColor: `hsl(${localColors.primary})` }}
                    />
                  )}
                </div>
              </div>

              <div className="settings-panel__color-field">
                <Label htmlFor="accent-color">{t("settings.customColors.accent")}</Label>
                <div className="settings-panel__color-input-row">
                  <Input
                    id="accent-color"
                    placeholder="160 60% 45%"
                    value={localColors.accent}
                    onChange={(e) =>
                      setLocalColors((prev) => ({ ...prev, accent: e.target.value }))
                    }
                    data-testid="input-color-accent"
                    className={!isValidHSL(localColors.accent) ? "border-destructive" : ""}
                  />
                  {localColors.accent && isValidHSL(localColors.accent) && (
                    <div
                      className="settings-panel__color-swatch"
                      style={{ backgroundColor: `hsl(${localColors.accent})` }}
                    />
                  )}
                </div>
              </div>

              <div className="settings-panel__color-field">
                <Label htmlFor="background-color">{t("settings.customColors.background")}</Label>
                <div className="settings-panel__color-input-row">
                  <Input
                    id="background-color"
                    placeholder="0 0% 100%"
                    value={localColors.background}
                    onChange={(e) =>
                      setLocalColors((prev) => ({ ...prev, background: e.target.value }))
                    }
                    data-testid="input-color-background"
                    className={!isValidHSL(localColors.background) ? "border-destructive" : ""}
                  />
                  {localColors.background && isValidHSL(localColors.background) && (
                    <div
                      className="settings-panel__color-swatch"
                      style={{ backgroundColor: `hsl(${localColors.background})` }}
                    />
                  )}
                </div>
              </div>
            </div>

            <div className="settings-panel__color-actions">
              <Button
                onClick={handleApplyColors}
                className="settings-panel__color-apply-btn"
                data-testid="button-apply-colors"
              >
                {t("settings.customColors.apply")}
              </Button>
              <Button
                variant="outline"
                onClick={handleResetColors}
                data-testid="button-reset-colors"
              >
                {t("settings.customColors.reset")}
              </Button>
            </div>
          </div>
          )}

          <Separator />

          {/* Games Settings - Only show on game pages */}
          {(pageContext === 'wordle' || pageContext === 'crossword' || pageContext === 'wordsearch' ||
            pageContext === 'sudoku' || pageContext === 'mathpuzzle' || pageContext === 'memorygame' ||
            pageContext === 'minesweeper') && (
            <>
              <div className="settings-panel__section">
                <h3 className="settings-panel__section-heading settings-panel__section-heading--with-icon">
                  <Gamepad2 style={{ height: "1rem", width: "1rem" }} />
                  {gameTypes.find(g => g.id === pageContext)?.name || 'Game'} Settings
                </h3>
                <p className="settings-panel__section-desc">
                  Configure hint settings for {gameTypes.find(g => g.id === pageContext)?.name || 'this game'}.
                </p>

                <div className="settings-panel__section">
                  {/* Global Hint Toggle */}
                  <div className="settings-panel__global-hint-row">
                    <div className="settings-panel__toggle-label-group">
                      <Label style={{ fontSize: "0.875rem", fontWeight: 500, cursor: "pointer" }}>
                        Enable Hints Globally
                      </Label>
                      <p className="settings-panel__toggle-sub">
                        Enable hints for all games by default
                      </p>
                    </div>
                    <Switch
                      checked={globalHintsEnabled}
                      onCheckedChange={handleToggleGlobalHints}
                    />
                  </div>

                  {/* Current Game Hint Setting */}
                  <div className="settings-panel__field">
                    <Label style={{ fontSize: "0.875rem", fontWeight: 500 }}>
                      {gameTypes.find(g => g.id === pageContext)?.name || 'Game'} Hints
                    </Label>
                    <p className="settings-panel__section-desc" style={{ marginBottom: "0.75rem" }}>
                      Override global setting for this game
                    </p>
                    <div className="settings-panel__game-toggle-row">
                      <Label htmlFor={`hint-${pageContext}`} className="settings-panel__game-toggle-label">
                        Enable hints for {gameTypes.find(g => g.id === pageContext)?.name || 'this game'}
                      </Label>
                      <Switch
                        id={`hint-${pageContext}`}
                        checked={gameHints[pageContext as GameType] ?? globalHintsEnabled ?? false}
                        onCheckedChange={(checked) => handleToggleGameHints(pageContext as GameType, checked)}
                      />
                    </div>
                  </div>
                </div>
              </div>
              <Separator />
            </>
          )}

          {/* Inventory Import/Export - Only show on inventory pages */}
          {pageContext === 'inventory' && (
            <>
              <div className="settings-panel__section">
                <h3 className="settings-panel__section-heading">
                  {t("settings.importExport")}
                </h3>
                <p className="settings-panel__section-desc">
                  Export or import your inventory data
                </p>

                <div className="settings-panel__section">
                  <div className="settings-panel__field">
                    <Label>{t("settings.importExport.export")}</Label>
                    <div className="settings-panel__io-btn-row">
                      <Button
                        variant="outline"
                        onClick={exportToJSON}
                        className="settings-panel__io-btn"
                        data-testid="button-export-json"
                      >
                        <FileJson style={{ height: "1rem", width: "1rem", marginRight: "0.5rem" }} />
                        JSON
                      </Button>
                      <Button
                        variant="outline"
                        onClick={exportToCSV}
                        className="settings-panel__io-btn"
                        data-testid="button-export-csv"
                      >
                        <FileSpreadsheet style={{ height: "1rem", width: "1rem", marginRight: "0.5rem" }} />
                        CSV
                      </Button>
                    </div>
                  </div>

                  <div className="settings-panel__field">
                    <Label>{t("settings.importExport.import")}</Label>
                    <div className="settings-panel__io-btn-row">
                      <Button
                        variant="outline"
                        onClick={() => handleImportClick("json")}
                        className="settings-panel__io-btn"
                        data-testid="button-import-json"
                      >
                        <Upload style={{ height: "1rem", width: "1rem", marginRight: "0.5rem" }} />
                        JSON
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => handleImportClick("csv")}
                        className="settings-panel__io-btn"
                        data-testid="button-import-csv"
                      >
                        <Upload style={{ height: "1rem", width: "1rem", marginRight: "0.5rem" }} />
                        CSV
                      </Button>
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept={importFormat === "json" ? ".json" : ".csv"}
                      onChange={handleFileChange}
                      style={{ display: "none" }}
                      data-testid="input-import-file"
                    />
                  </div>
                </div>
              </div>
              <Separator />
            </>
          )}

          {/* Budget Import/Export - Only show on budget page */}
          {pageContext === 'budget' && (
            <>
              <div className="settings-panel__section">
                <h3 className="settings-panel__section-heading">
                  Budget Import/Export
                </h3>
                <p className="settings-panel__section-desc">
                  Export or import your budget data
                </p>

                <div className="settings-panel__section">
                  <div className="settings-panel__field">
                    <Label>Export</Label>
                    <div className="settings-panel__io-btn-row">
                      <Button
                        variant="outline"
                        onClick={handleBudgetExportJSON}
                        className="settings-panel__io-btn"
                      >
                        <FileJson style={{ height: "1rem", width: "1rem", marginRight: "0.5rem" }} />
                        JSON
                      </Button>
                      <Button
                        variant="outline"
                        onClick={handleBudgetExportCSV}
                        className="settings-panel__io-btn"
                      >
                        <FileSpreadsheet style={{ height: "1rem", width: "1rem", marginRight: "0.5rem" }} />
                        CSV
                      </Button>
                    </div>
                  </div>

                  <div className="settings-panel__field">
                    <Label>Import</Label>
                    <div className="settings-panel__section">
                      <div className="settings-panel__io-btn-row">
                        <Button
                          variant={budgetImportFormat === "json" ? "default" : "outline"}
                          onClick={() => setBudgetImportFormat("json")}
                          className="settings-panel__io-btn"
                        >
                          <FileJson style={{ height: "1rem", width: "1rem", marginRight: "0.5rem" }} />
                          JSON
                        </Button>
                        <Button
                          variant={budgetImportFormat === "csv" ? "default" : "outline"}
                          onClick={() => setBudgetImportFormat("csv")}
                          className="settings-panel__io-btn"
                        >
                          <FileSpreadsheet style={{ height: "1rem", width: "1rem", marginRight: "0.5rem" }} />
                          CSV
                        </Button>
                      </div>
                      <div className="settings-panel__merge-row">
                        <div className="settings-panel__toggle-label-group">
                          <Label htmlFor="budget-import-merge" style={{ fontSize: "0.875rem", fontWeight: 500, cursor: "pointer" }}>
                            Merge with existing data
                          </Label>
                          <p className="settings-panel__toggle-sub">
                            {budgetImportMerge ? "New data will be added to existing" : "Existing data will be replaced"}
                          </p>
                        </div>
                        <Switch
                          id="budget-import-merge"
                          checked={budgetImportMerge}
                          onCheckedChange={setBudgetImportMerge}
                        />
                      </div>
                      <Button
                        variant="outline"
                        onClick={() => budgetFileInputRef.current?.click()}
                        className="settings-panel__full-width-btn"
                      >
                        <Upload style={{ height: "1rem", width: "1rem", marginRight: "0.5rem" }} />
                        Choose File
                      </Button>
                      <input
                        ref={budgetFileInputRef}
                        type="file"
                        accept={budgetImportFormat === "json" ? ".json" : ".csv"}
                        onChange={handleBudgetFileChange}
                        style={{ display: "none" }}
                      />
                    </div>
                  </div>
                </div>
              </div>
              <Separator />
            </>
          )}

          <Separator />

          {user?.role === "admin" && (
            <>
              <div className="settings-panel__section">
                <h3 className="settings-panel__section-heading">
                  {t("settings.administration")}
                </h3>
                <Button
                  variant="outline"
                  onClick={() => setLocation("/admin")}
                  className="settings-panel__full-width-btn"
                >
                  <Shield style={{ height: "1rem", width: "1rem", marginRight: "0.5rem" }} />
                  {t("settings.administration.panel")}
                </Button>
                {hasPermission("tool:funnies") && (
                  <Button
                    variant="outline"
                    onClick={() => window.open("/funnies", "_blank")}
                    className="settings-panel__full-width-btn"
                  >
                    <Film style={{ height: "1rem", width: "1rem", marginRight: "0.5rem" }} />
                    Funnie's Movie List
                    <ExternalLink style={{ marginLeft: "0.5rem", height: "0.75rem", width: "0.75rem" }} />
                  </Button>
                )}
              </div>
              <Separator />
            </>
          )}

          <div className="settings-panel__section">
            <h3 className="settings-panel__section-heading">
              {t("settings.help")}
            </h3>
            <div className="settings-panel__help-box">
              <div className="settings-panel__help-inner">
                <div className="settings-panel__help-icon-wrap">
                  <HelpCircle className="settings-panel__help-icon" />
                </div>
                <div className="settings-panel__help-text">
                  <p className="settings-panel__help-title">{t("settings.help.title")}</p>
                  <p className="settings-panel__help-desc">
                    {t("settings.help.description")}
                  </p>
                  <a
                    href="mailto:themisfit6311@gmail.com"
                    className="settings-panel__help-link"
                  >
                    <Mail style={{ height: "1rem", width: "1rem" }} />
                    themisfit6311@gmail.com
                  </a>
                </div>
              </div>
            </div>
          </div>

          <Separator />

          <div className="settings-panel__reset-wrap">
            <Button
              variant="outline"
              onClick={resetToDefaults}
              className="settings-panel__reset-btn"
              data-testid="button-reset-all"
            >
              <RotateCcw className="icon-xs" />
              {t("settings.resetAll")}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
