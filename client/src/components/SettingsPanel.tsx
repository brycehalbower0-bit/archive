import { useState, useEffect, useRef } from "react";
import { usePreferences, type ThemeMode, type UIScale } from "@/contexts/PreferencesContext";
import { useAuth } from "@/contexts/AuthContext";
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
import { Settings, Sun, Moon, Monitor, RotateCcw, Download, Upload, FileJson, FileSpreadsheet, LogOut, User, Mail, HelpCircle, Shield, Languages } from "lucide-react";
import { useLocation } from "wouter";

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
  } = usePreferences();

  const { user, logout } = useAuth();
  const { data: items } = useItems();
  const createItem = useCreateItem();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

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
          <SheetTitle className="text-xl font-display">Settings</SheetTitle>
          <SheetDescription>
            Customize the appearance and behavior of your inventory app.
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          <div className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Account
            </h3>
            <div className="flex items-center justify-between gap-4 p-3 bg-muted/30 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <User className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium" data-testid="text-username">{user?.username || "Unknown"}</p>
                  <p className="text-xs text-muted-foreground">Logged in</p>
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
                {isLoggingOut ? "Signing out..." : "Sign Out"}
              </Button>
            </div>
          </div>

          <Separator />

          <div className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Appearance
            </h3>

            <div className="space-y-2">
              <Label htmlFor="theme-select">Theme</Label>
              <div className="flex gap-2">
                <Button
                  variant={themeMode === "light" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setThemeMode("light")}
                  data-testid="button-theme-light"
                  className="flex-1"
                >
                  <Sun className="h-4 w-4 mr-2" />
                  Light
                </Button>
                <Button
                  variant={themeMode === "dark" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setThemeMode("dark")}
                  data-testid="button-theme-dark"
                  className="flex-1"
                >
                  <Moon className="h-4 w-4 mr-2" />
                  Dark
                </Button>
                <Button
                  variant={themeMode === "system" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setThemeMode("system")}
                  data-testid="button-theme-system"
                  className="flex-1"
                >
                  <Monitor className="h-4 w-4 mr-2" />
                  Auto
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="ui-scale">UI Size</Label>
              <Select
                value={uiScale}
                onValueChange={(value) => setUIScale(value as UIScale)}
              >
                <SelectTrigger id="ui-scale" data-testid="select-ui-scale">
                  <SelectValue placeholder="Select size" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="small" data-testid="option-scale-small">Small</SelectItem>
                  <SelectItem value="medium" data-testid="option-scale-medium">Medium</SelectItem>
                  <SelectItem value="large" data-testid="option-scale-large">Large</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="language-select">Language</Label>
              <Select
                value={language}
                onValueChange={(value) => setLanguage(value as "en" | "de" | "es")}
              >
                <SelectTrigger id="language-select">
                  <div className="flex items-center gap-2">
                    <Languages className="h-4 w-4" />
                    <SelectValue placeholder="Select language" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="en">English</SelectItem>
                  <SelectItem value="de">Deutsch (German)</SelectItem>
                  <SelectItem value="es">Español (Spanish)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Separator />

          <div className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Custom Theme Colors
            </h3>
            <p className="text-xs text-muted-foreground">
              Enter colors in HSL format: H S% L% (e.g., "220 90% 56%")
            </p>

            <div className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor="primary-color">Primary Color</Label>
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
                <Label htmlFor="accent-color">Accent Color</Label>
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
                <Label htmlFor="background-color">Background Color</Label>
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
                Apply Colors
              </Button>
              <Button
                variant="outline"
                onClick={handleResetColors}
                data-testid="button-reset-colors"
              >
                Reset
              </Button>
            </div>
          </div>

          <Separator />

          <div className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Import / Export Data
            </h3>
            <p className="text-xs text-muted-foreground">
              Export your inventory to a file or import items from a backup.
            </p>

            <div className="space-y-3">
              <div className="space-y-2">
                <Label>Export Inventory</Label>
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
                <Label>Import Inventory</Label>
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
                  Administration
                </h3>
                <Button
                  variant="outline"
                  onClick={() => setLocation("/admin")}
                  className="w-full"
                >
                  <Shield className="h-4 w-4 mr-2" />
                  Admin Panel
                </Button>
              </div>
              <Separator />
            </>
          )}

          <div className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Help & Support
            </h3>
            <div className="p-4 bg-muted/30 rounded-lg border border-border">
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <HelpCircle className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 space-y-2">
                  <p className="text-sm font-medium">Need Help?</p>
                  <p className="text-xs text-muted-foreground">
                    If you have any questions or need assistance, please don't hesitate to reach out to me.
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
              Reset All Settings
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
