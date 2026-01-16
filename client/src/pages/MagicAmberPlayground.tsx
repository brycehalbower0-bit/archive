import { useState } from "react";
import { usePreferences } from "@/contexts/PreferencesContext";
import {
  MagicCard,
  MagicPanel,
  MagicButton,
  MagicInput,
  MagicBadge,
  MagicIconFrame,
  MagicToolTile
} from "@/ui/magic-amber";
import { Sun, Moon, Package, Wallet, Calendar, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function MagicAmberPlayground() {
  const { themeMode, setThemeMode } = usePreferences();
  const [inputValue, setInputValue] = useState("");

  const toggleTheme = () => {
    if (themeMode === "dark") {
      setThemeMode("light");
    } else if (themeMode === "light") {
      setThemeMode("dark");
    } else {
      // system mode - switch to dark
      setThemeMode("dark");
    }
  };

  return (
    <div className="min-h-screen p-8 bg-background">
      <div className="max-w-6xl mx-auto space-y-12">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-foreground mb-2">Magic Amber Playground</h1>
            <p className="text-muted-foreground">
              Interactive showcase of Magic Amber Crystal UI components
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

        {/* Magic Panel */}
        <MagicPanel elevation={2}>
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-[var(--magic-text)]">Magic Panel</h2>
            <p className="text-[var(--magic-text-muted)]">
              This is a hero panel with elevated styling (elev-2)
            </p>
          </div>
        </MagicPanel>

        {/* Magic Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <MagicCard elevation={0} className="p-6">
            <h3 className="text-xl font-bold text-[var(--magic-text)] mb-2">Elevation 0</h3>
            <p className="text-[var(--magic-text-muted)]">Subtle shadow</p>
          </MagicCard>
          <MagicCard elevation={1} className="p-6">
            <h3 className="text-xl font-bold text-[var(--magic-text)] mb-2">Elevation 1</h3>
            <p className="text-[var(--magic-text-muted)]">Medium shadow</p>
          </MagicCard>
          <MagicCard elevation={2} className="p-6">
            <h3 className="text-xl font-bold text-[var(--magic-text)] mb-2">Elevation 2</h3>
            <p className="text-[var(--magic-text-muted)]">Strong shadow</p>
          </MagicCard>
        </div>

        {/* Buttons */}
        <div className="space-y-6">
          <h2 className="text-3xl font-bold text-foreground">Buttons</h2>
          <div className="flex flex-wrap gap-4">
            <MagicButton variant="default">Default</MagicButton>
            <MagicButton variant="outline">Outline</MagicButton>
            <MagicButton variant="ghost">Ghost</MagicButton>
            <MagicButton variant="accent">Accent</MagicButton>
            <MagicButton disabled>Disabled</MagicButton>
          </div>
        </div>

        {/* Inputs */}
        <div className="space-y-6">
          <h2 className="text-3xl font-bold text-foreground">Inputs</h2>
          <div className="space-y-4 max-w-md">
            <MagicInput
              placeholder="Enter text..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
            />
            <MagicInput type="email" placeholder="Email address" />
            <MagicInput type="password" placeholder="Password" />
          </div>
        </div>

        {/* Badges */}
        <div className="space-y-6">
          <h2 className="text-3xl font-bold text-foreground">Badges</h2>
          <div className="flex flex-wrap gap-4">
            <MagicBadge variant="default">Default</MagicBadge>
            <MagicBadge variant="accent">Accent</MagicBadge>
            <MagicBadge variant="outline">Outline</MagicBadge>
          </div>
        </div>

        {/* Icon Frames */}
        <div className="space-y-6">
          <h2 className="text-3xl font-bold text-foreground">Icon Frames</h2>
          <div className="flex flex-wrap gap-6">
            <MagicIconFrame size="sm">
              <Package className="h-6 w-6 text-[var(--magic-accent)]" />
            </MagicIconFrame>
            <MagicIconFrame size="md">
              <Wallet className="h-8 w-8 text-[var(--magic-accent)]" />
            </MagicIconFrame>
            <MagicIconFrame size="lg">
              <Calendar className="h-10 w-10 text-[var(--magic-accent)]" />
            </MagicIconFrame>
            <MagicIconFrame size="lg">
              <Sparkles className="h-10 w-10 text-[var(--magic-accent)]" />
            </MagicIconFrame>
          </div>
        </div>

        {/* Tool Tiles */}
        <div className="space-y-6">
          <h2 className="text-3xl font-bold text-foreground">Tool Tiles</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <MagicToolTile
              icon={<Package className="h-8 w-8" />}
              title="Sample Tool"
              subtitle="This is a demonstration of the Magic Tool Tile component"
              available={true}
              onOpen={() => alert("Tool opened!")}
            />
            <MagicToolTile
              icon={<Wallet className="h-8 w-8" />}
              title="Coming Soon Tool"
              subtitle="This tool is not yet available"
              available={false}
              onOpen={() => {}}
            />
          </div>
        </div>

        {/* Current Theme Info */}
        <MagicCard elevation={1} className="p-6">
          <h3 className="text-xl font-bold text-[var(--magic-text)] mb-4">Theme Info</h3>
          <div className="space-y-2 text-[var(--magic-text-muted)]">
            <p>Current Theme Mode: <strong className="text-[var(--magic-text)]">{themeMode}</strong></p>
            <p>Magic Amber Theme: <strong className="text-[var(--magic-text)]">Active</strong></p>
            <p className="text-sm mt-4">
              All components in this playground are styled using the Magic Amber Crystal UI system.
              Toggle between dark and light modes to see how the theme adapts.
            </p>
          </div>
        </MagicCard>
      </div>
    </div>
  );
}
