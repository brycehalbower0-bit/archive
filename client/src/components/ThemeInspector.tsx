import { useState, useEffect } from "react";
import { usePreferences } from "@/contexts/PreferencesContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { X, Copy, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ThemeInspectorProps {
  enabled: boolean;
  onClose: () => void;
}

export function ThemeInspector({ enabled, onClose }: ThemeInspectorProps) {
  const { themeMode, uiStyle, notebookPreferences } = usePreferences();
  const { toast } = useToast();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [computedStyles, setComputedStyles] = useState<Record<string, string>>({});
  const [htmlClasses, setHtmlClasses] = useState<string[]>([]);
  const [dataAttributes, setDataAttributes] = useState<Record<string, string>>({});
  const [cssVariables, setCssVariables] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!enabled) return;

    const updateInspector = () => {
      const html = document.documentElement;
      const computed = window.getComputedStyle(html);
      
      // Get HTML classes
      setHtmlClasses(Array.from(html.classList));

      // Get data attributes
      const dataAttrs: Record<string, string> = {};
      Array.from(html.attributes).forEach((attr) => {
        if (attr.name.startsWith("data-")) {
          dataAttrs[attr.name] = attr.value;
        }
      });
      setDataAttributes(dataAttrs);

      // Get CSS variables (--nb-*)
      const nbVars: Record<string, string> = {};
      Array.from(document.styleSheets).forEach((sheet) => {
        try {
          Array.from(sheet.cssRules).forEach((rule) => {
            if (rule instanceof CSSStyleRule) {
              Array.from(rule.style).forEach((prop) => {
                if (prop.startsWith("--nb-")) {
                  const value = computed.getPropertyValue(prop).trim();
                  if (value) {
                    nbVars[prop] = value;
                  }
                }
              });
            }
          });
        } catch (e) {
          // Cross-origin stylesheets will throw
        }
      });
      setCssVariables(nbVars);

      // Get computed styles for key properties
      setComputedStyles({
        backgroundColor: computed.backgroundColor,
        color: computed.color,
        fontFamily: computed.fontFamily,
        fontSize: computed.fontSize,
      });
    };

    updateInspector();

    // Update on theme changes
    const observer = new MutationObserver(updateInspector);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-nb-grain", "data-nb-lines", "data-nb-margin"],
    });

    return () => observer.disconnect();
  }, [enabled]);

  const copyToClipboard = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
      toast({
        title: "Copied",
        description: "Value copied to clipboard",
      });
    } catch (err) {
      toast({
        title: "Copy failed",
        description: "Failed to copy to clipboard",
        variant: "destructive",
      });
    }
  };

  if (!enabled) return null;

  const effectiveTheme = themeMode === "system"
    ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
    : themeMode;

  return (
    <Card className="fixed bottom-4 right-4 w-96 max-h-[80vh] overflow-y-auto z-50 shadow-2xl">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <div>
          <CardTitle>Theme Inspector</CardTitle>
          <CardDescription>Debug theme settings and styles</CardDescription>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Theme Mode */}
        <div>
          <h3 className="text-sm font-semibold mb-2">Theme Mode</h3>
          <div className="flex items-center gap-2">
            <Badge variant="outline">{themeMode}</Badge>
            {themeMode === "system" && (
              <Badge variant="secondary">Effective: {effectiveTheme}</Badge>
            )}
          </div>
        </div>

        {/* UI Style */}
        <div>
          <h3 className="text-sm font-semibold mb-2">UI Style</h3>
          <Badge variant="outline">{uiStyle}</Badge>
        </div>

        {/* HTML Classes */}
        {htmlClasses.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold mb-2">HTML Classes</h3>
            <div className="flex flex-wrap gap-1">
              {htmlClasses.map((cls) => (
                <Badge key={cls} variant="secondary">{cls}</Badge>
              ))}
            </div>
          </div>
        )}

        {/* Data Attributes */}
        {Object.keys(dataAttributes).length > 0 && (
          <div>
            <h3 className="text-sm font-semibold mb-2">Data Attributes</h3>
            <div className="space-y-1">
              {Object.entries(dataAttributes).map(([key, value]) => (
                <div key={key} className="flex items-center justify-between gap-2 text-xs">
                  <code className="bg-muted px-2 py-1 rounded flex-1">{key}="{value}"</code>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    onClick={() => copyToClipboard(`${key}="${value}"`, key)}
                  >
                    {copiedKey === key ? (
                      <Check className="h-3 w-3" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Notebook Preferences */}
        {uiStyle === "notebook" && (
          <div>
            <h3 className="text-sm font-semibold mb-2">Notebook Preferences</h3>
            <div className="space-y-1 text-xs">
              <div>Grain: <Badge variant="outline">{notebookPreferences.grain ? "on" : "off"}</Badge></div>
              <div>Lines: <Badge variant="outline">{notebookPreferences.lines}</Badge></div>
              <div>Margin: <Badge variant="outline">{notebookPreferences.margin ? "on" : "off"}</Badge></div>
            </div>
          </div>
        )}

        {/* CSS Variables */}
        {Object.keys(cssVariables).length > 0 && (
          <div>
            <h3 className="text-sm font-semibold mb-2">Notebook CSS Variables</h3>
            <div className="space-y-1 max-h-48 overflow-y-auto">
              {Object.entries(cssVariables)
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([key, value]) => (
                  <div key={key} className="flex items-start justify-between gap-2 text-xs">
                    <div className="flex-1 min-w-0">
                      <code className="block bg-muted px-2 py-1 rounded mb-1">{key}</code>
                      <code className="block text-muted-foreground break-all">{value}</code>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 flex-shrink-0"
                      onClick={() => copyToClipboard(value, key)}
                    >
                      {copiedKey === key ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </Button>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Computed Styles */}
        {Object.keys(computedStyles).length > 0 && (
          <div>
            <h3 className="text-sm font-semibold mb-2">Computed Styles (html)</h3>
            <div className="space-y-1 text-xs">
              {Object.entries(computedStyles).map(([key, value]) => (
                <div key={key} className="flex items-center justify-between gap-2">
                  <code className="bg-muted px-2 py-1 rounded flex-1">{key}: {value}</code>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    onClick={() => copyToClipboard(value, `computed-${key}`)}
                  >
                    {copiedKey === `computed-${key}` ? (
                      <Check className="h-3 w-3" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
