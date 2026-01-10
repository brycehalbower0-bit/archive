import { useState, useEffect, useRef } from "react";
import { usePreferences, type ThemeMode, type UIScale } from "@/contexts/PreferencesContext";
import { useAuth } from "@/contexts/AuthContext";
import { useToolSettings } from "@/contexts/ToolSettingsContext";
import { useItems, useCreateItem } from "@/hooks/use-items";
import { useToast } from "@/hooks/use-toast";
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
import { Settings, Sun, Moon, Monitor, RotateCcw, Download, Upload, FileJson, FileSpreadsheet, LogOut, User, Mail, HelpCircle, Shield, Languages, Gamepad2 } from "lucide-react";
import { useLocation } from "wouter";
import { Switch } from "@/components/ui/switch";
import type { GameType } from "@shared/schema";

export function SettingsPanel() {
  const {
    themeMode,
    uiScale,
    language,
    customColors,
    setThemeMode,
    setUIScale,
    setLanguage,
    setCustomColors,
    resetToDefaults,
    t,
  } = usePreferences();

  const { user, logout } = useAuth();
  const { data: items } = useItems();
  const createItem = useCreateItem();
  const { toast } = useToast();
  const { getSetting, setSetting } = useToolSettings();
  const [, setLocation] = useLocation();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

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

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" data-testid="button-settings">
          <Settings className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent className="w-[340px] sm:w-[400px] overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="text-xl font-display">{t("settings.title")}</SheetTitle>
          <SheetDescription>
            {t("settings.description")}
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          <div className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              {t("settings.account")}
            </h3>
            <div className="flex items-center justify-between gap-4 p-3 bg-muted/30 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <User className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium" data-testid="text-username">{user?.username || "Unknown"}</p>
                  <p className="text-xs text-muted-foreground">{t("settings.loggedIn")}</p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleLogout}
                disabled={isLoggingOut}
                data-testid="button-logout"
              >
                <LogOut className="h-4 w-4 mr-2" />
                {isLoggingOut ? t("settings.signingOut") : t("settings.signOut")}
              </Button>
            </div>
          </div>

          <Separator />

          <div className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              {t("settings.appearance")}
            </h3>

            <div className="space-y-2">
              <Label htmlFor="theme-select">{t("settings.theme")}</Label>
              <div className="flex gap-2">
                <Button
                  variant={themeMode === "light" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setThemeMode("light")}
                  data-testid="button-theme-light"
                  className="flex-1"
                >
                  <Sun className="h-4 w-4 mr-2" />
                  {t("settings.theme.light")}
                </Button>
                <Button
                  variant={themeMode === "dark" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setThemeMode("dark")}
                  data-testid="button-theme-dark"
                  className="flex-1"
                >
                  <Moon className="h-4 w-4 mr-2" />
                  {t("settings.theme.dark")}
                </Button>
                <Button
                  variant={themeMode === "system" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setThemeMode("system")}
                  data-testid="button-theme-system"
                  className="flex-1"
                >
                  <Monitor className="h-4 w-4 mr-2" />
                  {t("settings.theme.system")}
                </Button>
              </div>
            </div>

            <div className="space-y-2">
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

            <div className="space-y-2">
              <Label htmlFor="language-select">{t("settings.language")}</Label>
              <Select
                value={language}
                onValueChange={(value) => setLanguage(value as "en" | "de" | "es")}
              >
                <SelectTrigger id="language-select">
                  <div className="flex items-center gap-2">
                    <Languages className="h-4 w-4" />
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

          <div className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              {t("settings.customColors")}
            </h3>
            <p className="text-xs text-muted-foreground">
              {t("settings.customColors.description")}
            </p>

            <div className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor="primary-color">{t("settings.customColors.primary")}</Label>
                <div className="flex gap-2">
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
                      className="w-10 h-10 rounded-md border"
                      style={{ backgroundColor: `hsl(${localColors.primary})` }}
                    />
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="accent-color">{t("settings.customColors.accent")}</Label>
                <div className="flex gap-2">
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
                      className="w-10 h-10 rounded-md border"
                      style={{ backgroundColor: `hsl(${localColors.accent})` }}
                    />
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="background-color">{t("settings.customColors.background")}</Label>
                <div className="flex gap-2">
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
                      className="w-10 h-10 rounded-md border"
                      style={{ backgroundColor: `hsl(${localColors.background})` }}
                    />
                  )}
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                onClick={handleApplyColors}
                className="flex-1"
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

          <Separator />

          {/* Games Settings */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <Gamepad2 className="h-4 w-4" />
              Games Settings
            </h3>
            <p className="text-xs text-muted-foreground">
              Configure hint settings for games. Hints are disabled by default.
            </p>
            
            <div className="space-y-4">
              {/* Global Hint Toggle */}
              <div className="flex items-center justify-between p-3 rounded-lg border">
                <div className="space-y-0.5">
                  <Label className="text-sm font-medium cursor-pointer">
                    Enable Hints Globally
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Enable hints for all games by default
                  </p>
                </div>
                <Switch
                  checked={globalHintsEnabled}
                  onCheckedChange={handleToggleGlobalHints}
                />
              </div>

              {/* Per-Game Hint Settings */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Per-Game Hint Settings</Label>
                <p className="text-xs text-muted-foreground mb-3">
                  Override global setting for specific games
                </p>
                <div className="space-y-2">
                  {gameTypes.map((game) => {
                    const isEnabled = gameHints[game.id] ?? globalHintsEnabled ?? false;
                    return (
                      <div
                        key={game.id}
                        className="flex items-center justify-between p-2 rounded-lg border border-border/50 hover:bg-muted/30 transition-colors"
                      >
                        <Label htmlFor={`hint-${game.id}`} className="text-sm cursor-pointer flex-1">
                          {game.name}
                        </Label>
                        <Switch
                          id={`hint-${game.id}`}
                          checked={isEnabled}
                          onCheckedChange={(checked) => handleToggleGameHints(game.id, checked)}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <Separator />

          <div className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              {t("settings.importExport")}
            </h3>
            <p className="text-xs text-muted-foreground">
              {t("settings.importExport.description")}
            </p>

            <div className="space-y-3">
              <div className="space-y-2">
                <Label>{t("settings.importExport.export")}</Label>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={exportToJSON}
                    className="flex-1"
                    data-testid="button-export-json"
                  >
                    <FileJson className="h-4 w-4 mr-2" />
                    JSON
                  </Button>
                  <Button
                    variant="outline"
                    onClick={exportToCSV}
                    className="flex-1"
                    data-testid="button-export-csv"
                  >
                    <FileSpreadsheet className="h-4 w-4 mr-2" />
                    CSV
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label>{t("settings.importExport.import")}</Label>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => handleImportClick("json")}
                    className="flex-1"
                    data-testid="button-import-json"
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    JSON
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => handleImportClick("csv")}
                    className="flex-1"
                    data-testid="button-import-csv"
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    CSV
                  </Button>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={importFormat === "json" ? ".json" : ".csv"}
                  onChange={handleFileChange}
                  className="hidden"
                  data-testid="input-import-file"
                />
              </div>
            </div>
          </div>

          <Separator />

          {user?.role === "admin" && (
            <>
              <div className="space-y-4">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  {t("settings.administration")}
                </h3>
                <Button
                  variant="outline"
                  onClick={() => setLocation("/admin")}
                  className="w-full"
                >
                  <Shield className="h-4 w-4 mr-2" />
                  {t("settings.administration.panel")}
                </Button>
              </div>
              <Separator />
            </>
          )}

          <div className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              {t("settings.help")}
            </h3>
            <div className="p-4 bg-muted/30 rounded-lg border border-border">
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <HelpCircle className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 space-y-2">
                  <p className="text-sm font-medium">{t("settings.help.title")}</p>
                  <p className="text-xs text-muted-foreground">
                    {t("settings.help.description")}
                  </p>
                  <a
                    href="mailto:themisfit6311@gmail.com"
                    className="inline-flex items-center gap-2 text-sm text-primary hover:underline transition-colors"
                  >
                    <Mail className="h-4 w-4" />
                    themisfit6311@gmail.com
                  </a>
                </div>
              </div>
            </div>
          </div>

          <Separator />

          <div className="pt-2">
            <Button
              variant="outline"
              onClick={resetToDefaults}
              className="w-full"
              data-testid="button-reset-all"
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              {t("settings.resetAll")}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
