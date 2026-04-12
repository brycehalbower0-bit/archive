import { useState, useEffect } from "react";
import { usePreferences } from "@/contexts/PreferencesContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { X, Copy, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import "./ThemeInspector.css";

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
    <Card className="theme-inspector">
      <CardHeader className="theme-inspector__header">
        <div>
          <CardTitle>Theme Inspector</CardTitle>
          <CardDescription>Debug theme settings and styles</CardDescription>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="theme-inspector__icon-sm" />
        </Button>
      </CardHeader>
      <CardContent>
        <div className="theme-inspector__content-stack">
        {/* Theme Mode */}
        <div className="theme-inspector__section">
          <h3 className="theme-inspector__section-title">Theme Mode</h3>
          <div className="theme-inspector__mode-row">
            <Badge variant="outline">{themeMode}</Badge>
            {themeMode === "system" && (
              <Badge variant="secondary">Effective: {effectiveTheme}</Badge>
            )}
          </div>
        </div>

        {/* UI Style */}
        <div className="theme-inspector__section">
          <h3 className="theme-inspector__section-title">UI Style</h3>
          <Badge variant="outline">{uiStyle}</Badge>
        </div>

        {/* HTML Classes */}
        {htmlClasses.length > 0 && (
          <div className="theme-inspector__section">
            <h3 className="theme-inspector__section-title">HTML Classes</h3>
            <div className="theme-inspector__classes-list">
              {htmlClasses.map((cls) => (
                <Badge key={cls} variant="secondary">{cls}</Badge>
              ))}
            </div>
          </div>
        )}

        {/* Data Attributes */}
        {Object.keys(dataAttributes).length > 0 && (
          <div className="theme-inspector__section">
            <h3 className="theme-inspector__section-title">Data Attributes</h3>
            <div className="theme-inspector__attrs-list">
              {Object.entries(dataAttributes).map(([key, value]) => (
                <div key={key} className="theme-inspector__attr-row">
                  <code className="theme-inspector__attr-code">{key}="{value}"</code>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="theme-inspector__copy-btn"
                    onClick={() => copyToClipboard(`${key}="${value}"`, key)}
                  >
                    {copiedKey === key ? (
                      <Check className="theme-inspector__icon-xs" />
                    ) : (
                      <Copy className="theme-inspector__icon-xs" />
                    )}
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Notebook Preferences */}
        {uiStyle === "notebook" && (
          <div className="theme-inspector__section">
            <h3 className="theme-inspector__section-title">Notebook Preferences</h3>
            <div className="theme-inspector__nb-prefs">
              <div>Grain: <Badge variant="outline">{notebookPreferences.grain ? "on" : "off"}</Badge></div>
              <div>Lines: <Badge variant="outline">{notebookPreferences.lines}</Badge></div>
              <div>Margin: <Badge variant="outline">{notebookPreferences.margin ? "on" : "off"}</Badge></div>
            </div>
          </div>
        )}

        {/* CSS Variables */}
        {Object.keys(cssVariables).length > 0 && (
          <div className="theme-inspector__section">
            <h3 className="theme-inspector__section-title">Notebook CSS Variables</h3>
            <div className="theme-inspector__vars-scroll">
              {Object.entries(cssVariables)
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([key, value]) => (
                  <div key={key} className="theme-inspector__var-row">
                    <div className="theme-inspector__var-info">
                      <code className="theme-inspector__var-key">{key}</code>
                      <code className="theme-inspector__var-value">{value}</code>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="theme-inspector__var-copy-btn"
                      onClick={() => copyToClipboard(value, key)}
                    >
                      {copiedKey === key ? (
                        <Check className="theme-inspector__icon-xs" />
                      ) : (
                        <Copy className="theme-inspector__icon-xs" />
                      )}
                    </Button>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Computed Styles */}
        {Object.keys(computedStyles).length > 0 && (
          <div className="theme-inspector__section">
            <h3 className="theme-inspector__section-title">Computed Styles (html)</h3>
            <div className="theme-inspector__computed-list">
              {Object.entries(computedStyles).map(([key, value]) => (
                <div key={key} className="theme-inspector__computed-row">
                  <code className="theme-inspector__computed-code">{key}: {value}</code>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="theme-inspector__copy-btn"
                    onClick={() => copyToClipboard(value, `computed-${key}`)}
                  >
                    {copiedKey === `computed-${key}` ? (
                      <Check className="theme-inspector__icon-xs" />
                    ) : (
                      <Copy className="theme-inspector__icon-xs" />
                    )}
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
        </div>
      </CardContent>
    </Card>
  );
}
