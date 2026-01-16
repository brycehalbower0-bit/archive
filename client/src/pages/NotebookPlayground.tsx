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
      <div className="min-h-screen p-8">
        <div className="max-w-6xl mx-auto space-y-12">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-[var(--nb-ink)] mb-2">Notebook Playground</h1>
              <p className="text-[var(--nb-ink-muted)]">
                Interactive showcase of Notebook theme components
              </p>
            </div>
            <Button onClick={toggleTheme} variant="outline">
              {themeMode === "dark" ? (
                <>
                  <Sun className="mr-2 h-4 w-4" />
                  Switch to Light
                </>
              ) : (
                <>
                  <Moon className="mr-2 h-4 w-4" />
                  Switch to Dark
                </>
              )}
            </Button>
          </div>

          {/* Feature Toggles */}
          <NotebookPanel elevation={2}>
            <h2 className="text-2xl font-bold text-[var(--nb-ink)] mb-4">Notebook Settings</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="playground-grain">Paper Grain</Label>
                  <p className="text-xs text-[var(--nb-ink-muted)]">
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

              <div className="space-y-2">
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

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="playground-margin">Margin Line</Label>
                  <p className="text-xs text-[var(--nb-ink-muted)]">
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
            <div className="space-y-4">
              <h2 className="text-2xl font-bold text-[var(--nb-ink)]">Notebook Panel</h2>
              <p className="text-[var(--nb-ink-muted)]">
                This is a hero panel with elevated styling (elev-2)
              </p>
            </div>
          </NotebookPanel>

          {/* Notebook Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <NotebookCard elevation={0} className="p-6">
              <h3 className="text-xl font-bold text-[var(--nb-ink)] mb-2">Elevation 0</h3>
              <p className="text-[var(--nb-ink-muted)]">Subtle shadow</p>
            </NotebookCard>
            <NotebookCard elevation={1} className="p-6">
              <h3 className="text-xl font-bold text-[var(--nb-ink)] mb-2">Elevation 1</h3>
              <p className="text-[var(--nb-ink-muted)]">Medium shadow</p>
            </NotebookCard>
            <NotebookCard elevation={2} className="p-6">
              <h3 className="text-xl font-bold text-[var(--nb-ink)] mb-2">Elevation 2</h3>
              <p className="text-[var(--nb-ink-muted)]">Strong shadow</p>
            </NotebookCard>
          </div>

          {/* Buttons */}
          <div className="space-y-6">
            <h2 className="text-3xl font-bold text-[var(--nb-ink)]">Buttons</h2>
            <div className="flex flex-wrap gap-4">
              <NotebookButton variant="default">Default</NotebookButton>
              <NotebookButton variant="outline">Outline</NotebookButton>
              <NotebookButton variant="ink">Ink</NotebookButton>
              <NotebookButton variant="paper">Paper</NotebookButton>
              <NotebookButton disabled>Disabled</NotebookButton>
            </div>
          </div>

          {/* Inputs */}
          <div className="space-y-6">
            <h2 className="text-3xl font-bold text-[var(--nb-ink)]">Inputs</h2>
            <div className="space-y-4 max-w-md">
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
          <div className="space-y-6">
            <h2 className="text-3xl font-bold text-[var(--nb-ink)]">Badges</h2>
            <div className="flex flex-wrap gap-4">
              <NotebookBadge variant="default">Default</NotebookBadge>
              <NotebookBadge variant="accent">Accent</NotebookBadge>
              <NotebookBadge variant="outline">Outline</NotebookBadge>
            </div>
          </div>

          {/* Icon Stamps */}
          <div className="space-y-6">
            <h2 className="text-3xl font-bold text-[var(--nb-ink)]">Icon Stamps</h2>
            <div className="flex flex-wrap gap-6">
              <NotebookIconStamp size="sm">
                <Package className="h-6 w-6" />
              </NotebookIconStamp>
              <NotebookIconStamp size="md">
                <Wallet className="h-8 w-8" />
              </NotebookIconStamp>
              <NotebookIconStamp size="lg">
                <Calendar className="h-10 w-10" />
              </NotebookIconStamp>
              <NotebookIconStamp size="lg">
                <Sparkles className="h-10 w-10" />
              </NotebookIconStamp>
            </div>
          </div>

          {/* Tool Entries */}
          <div className="space-y-6">
            <h2 className="text-3xl font-bold text-[var(--nb-ink)]">Tool Entries</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <NotebookToolEntry
                icon={<Package className="h-8 w-8" />}
                title="Sample Tool"
                description="This is a demonstration of the Notebook Tool Entry component"
                available={true}
                onOpen={() => alert("Tool opened!")}
              />
              <NotebookToolEntry
                icon={<Wallet className="h-8 w-8" />}
                title="Coming Soon Tool"
                description="This tool is not yet available"
                available={false}
                onOpen={() => {}}
              />
            </div>
          </div>

          {/* Current Theme Info */}
          <NotebookCard elevation={1} className="p-6">
            <h3 className="text-xl font-bold text-[var(--nb-ink)] mb-4">Theme Info</h3>
            <div className="space-y-2 text-[var(--nb-ink-muted)]">
              <p>Current Theme Mode: <strong className="text-[var(--nb-ink)]">{themeMode}</strong></p>
              <p>Notebook Theme: <strong className="text-[var(--nb-ink)]">Active</strong></p>
              <p className="text-sm mt-4">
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
