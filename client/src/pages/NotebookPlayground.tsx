import { useState } from "react";
import { usePreferences } from "@/contexts/PreferencesContext";
import {
  NotebookCard,
  NotebookPanel,
  NotebookButton,
  NotebookInput,
  NotebookBadge,
  NotebookIconStamp,
  NotebookToolEntry,
  NotebookPage
} from "@/ui/notebook";
import { Sun, Moon, Package, Wallet, Calendar, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import "./NotebookPlayground.css";

export default function NotebookPlayground() {
  const { themeMode, setThemeMode, notebookPreferences, setNotebookPreferences } = usePreferences();
  const [inputValue, setInputValue] = useState("");

  const toggleTheme = () => {
    if (themeMode === "dark") {
      setThemeMode("light");
    } else if (themeMode === "light") {
      setThemeMode("dark");
    } else {
      setThemeMode("dark");
    }
  };

  return (
    <NotebookPage>
      <div className="notebook-playground">
        <div className="notebook-playground__inner">
          {/* Header */}
          <div className="notebook-playground__header">
            <div>
              <h1 className="notebook-playground__header-title">Notebook Playground</h1>
              <p className="notebook-playground__header-subtitle">
                Interactive showcase of Notebook theme components
              </p>
            </div>
            <Button onClick={toggleTheme} variant="outline">
              {themeMode === "dark" ? (
                <>
                  <Sun className="icon-xs" />
                  Switch to Light
                </>
              ) : (
                <>
                  <Moon className="icon-xs" />
                  Switch to Dark
                </>
              )}
            </Button>
          </div>

          {/* Feature Toggles */}
          <NotebookPanel elevation={2}>
            <h2 className="notebook-playground__section-title-2xl">Notebook Settings</h2>
            <div className="notebook-playground__settings-rows">
              <div className="notebook-playground__settings-row">
                <div className="notebook-playground__settings-label-group">
                  <Label htmlFor="playground-grain">Paper Grain</Label>
                  <p className="notebook-playground__settings-hint">
                    Add subtle paper texture
                  </p>
                </div>
                <Switch
                  id="playground-grain"
                  checked={notebookPreferences.grain}
                  onCheckedChange={(checked) => {
                    setNotebookPreferences({
                      ...notebookPreferences,
                      grain: checked,
                    });
                  }}
                />
              </div>

              <div className="notebook-playground__settings-select-group">
                <Label htmlFor="playground-lines">Paper Lines</Label>
                <Select
                  value={notebookPreferences.lines}
                  onValueChange={(value: 'ruled' | 'dotted' | 'none') => {
                    setNotebookPreferences({
                      ...notebookPreferences,
                      lines: value,
                    });
                  }}
                >
                  <SelectTrigger id="playground-lines">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ruled">Ruled Lines</SelectItem>
                    <SelectItem value="dotted">Dotted Grid</SelectItem>
                    <SelectItem value="none">None</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="notebook-playground__settings-row">
                <div className="notebook-playground__settings-label-group">
                  <Label htmlFor="playground-margin">Margin Line</Label>
                  <p className="notebook-playground__settings-hint">
                    Show vertical margin line
                  </p>
                </div>
                <Switch
                  id="playground-margin"
                  checked={notebookPreferences.margin}
                  onCheckedChange={(checked) => {
                    setNotebookPreferences({
                      ...notebookPreferences,
                      margin: checked,
                    });
                  }}
                />
              </div>
            </div>
          </NotebookPanel>

          {/* Notebook Panel */}
          <NotebookPanel elevation={2}>
            <div className="notebook-playground__panel-inner">
              <h2 className="notebook-playground__section-title-2xl" style={{ marginBottom: 0 }}>Notebook Panel</h2>
              <p className="notebook-playground__section-description">
                This is a hero panel with elevated styling (elev-2)
              </p>
            </div>
          </NotebookPanel>

          {/* Notebook Cards */}
          <div className="notebook-playground__cards-grid">
            <NotebookCard elevation={0} className="playground-section-pad">
              <h3 className="notebook-playground__card-title">Elevation 0</h3>
              <p className="notebook-playground__card-text">Subtle shadow</p>
            </NotebookCard>
            <NotebookCard elevation={1} className="playground-section-pad">
              <h3 className="notebook-playground__card-title">Elevation 1</h3>
              <p className="notebook-playground__card-text">Medium shadow</p>
            </NotebookCard>
            <NotebookCard elevation={2} className="playground-section-pad">
              <h3 className="notebook-playground__card-title">Elevation 2</h3>
              <p className="notebook-playground__card-text">Strong shadow</p>
            </NotebookCard>
          </div>

          {/* Buttons */}
          <div className="notebook-playground__section">
            <h2 className="notebook-playground__section-title-3xl">Buttons</h2>
            <div className="notebook-playground__button-row">
              <NotebookButton variant="default">Default</NotebookButton>
              <NotebookButton variant="outline">Outline</NotebookButton>
              <NotebookButton variant="ink">Ink</NotebookButton>
              <NotebookButton variant="paper">Paper</NotebookButton>
              <NotebookButton disabled>Disabled</NotebookButton>
            </div>
          </div>

          {/* Inputs */}
          <div className="notebook-playground__section">
            <h2 className="notebook-playground__section-title-3xl">Inputs</h2>
            <div className="notebook-playground__inputs-stack">
              <NotebookInput
                placeholder="Enter text..."
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
              />
              <NotebookInput type="email" placeholder="Email address" />
              <NotebookInput type="password" placeholder="Password" />
            </div>
          </div>

          {/* Badges */}
          <div className="notebook-playground__section">
            <h2 className="notebook-playground__section-title-3xl">Badges</h2>
            <div className="notebook-playground__button-row">
              <NotebookBadge variant="default">Default</NotebookBadge>
              <NotebookBadge variant="accent">Accent</NotebookBadge>
              <NotebookBadge variant="outline">Outline</NotebookBadge>
            </div>
          </div>

          {/* Icon Stamps */}
          <div className="notebook-playground__section">
            <h2 className="notebook-playground__section-title-3xl">Icon Stamps</h2>
            <div className="notebook-playground__icon-row">
              <NotebookIconStamp size="sm">
                <Package className="icon-md" />
              </NotebookIconStamp>
              <NotebookIconStamp size="md">
                <Wallet className="icon-lg" />
              </NotebookIconStamp>
              <NotebookIconStamp size="lg">
                <Calendar className="icon-xl" />
              </NotebookIconStamp>
              <NotebookIconStamp size="lg">
                <Sparkles className="icon-xl" />
              </NotebookIconStamp>
            </div>
          </div>

          {/* Tool Entries */}
          <div className="notebook-playground__section">
            <h2 className="notebook-playground__section-title-3xl">Tool Entries</h2>
            <div className="notebook-playground__tools-grid">
              <NotebookToolEntry
                icon={<Package className="icon-lg" />}
                title="Sample Tool"
                description="This is a demonstration of the Notebook Tool Entry component"
                available={true}
                onOpen={() => alert("Tool opened!")}
              />
              <NotebookToolEntry
                icon={<Wallet className="icon-lg" />}
                title="Coming Soon Tool"
                description="This tool is not yet available"
                available={false}
                onOpen={() => {}}
              />
            </div>
          </div>

          {/* Current Theme Info */}
          <NotebookCard elevation={1} className="playground-section-pad">
            <h3 className="notebook-playground__theme-card-title">Theme Info</h3>
            <div className="notebook-playground__theme-info-stack">
              <p>Current Theme Mode: <strong className="notebook-playground__theme-info-strong">{themeMode}</strong></p>
              <p>Notebook Theme: <strong className="notebook-playground__theme-info-strong">Active</strong></p>
              <p className="notebook-playground__theme-info-note">
                All components in this playground are styled using the Notebook theme system.
                Toggle between dark and light modes to see how the theme adapts.
              </p>
            </div>
          </NotebookCard>
        </div>
      </div>
    </NotebookPage>
  );
}
