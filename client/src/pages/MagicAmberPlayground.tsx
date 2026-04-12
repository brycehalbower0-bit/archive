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
import "./MagicAmberPlayground.css";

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
    <div className="magic-playground">
      <div className="magic-playground__inner">
        {/* Header */}
        <div className="magic-playground__header">
          <div>
            <h1 className="magic-playground__header-title">Magic Amber Playground</h1>
            <p className="magic-playground__header-subtitle">
              Interactive showcase of Magic Amber Crystal UI components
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

        {/* Magic Panel */}
        <MagicPanel elevation={2}>
          <div className="magic-playground__panel-inner">
            <h2 className="magic-playground__panel-title">Magic Panel</h2>
            <p className="magic-playground__panel-description">
              This is a hero panel with elevated styling (elev-2)
            </p>
          </div>
        </MagicPanel>

        {/* Magic Cards */}
        <div className="magic-playground__cards-grid">
          <MagicCard elevation={0} className="playground-section-pad">
            <h3 className="magic-playground__card-title">Elevation 0</h3>
            <p className="magic-playground__card-text">Subtle shadow</p>
          </MagicCard>
          <MagicCard elevation={1} className="playground-section-pad">
            <h3 className="magic-playground__card-title">Elevation 1</h3>
            <p className="magic-playground__card-text">Medium shadow</p>
          </MagicCard>
          <MagicCard elevation={2} className="playground-section-pad">
            <h3 className="magic-playground__card-title">Elevation 2</h3>
            <p className="magic-playground__card-text">Strong shadow</p>
          </MagicCard>
        </div>

        {/* Buttons */}
        <div className="magic-playground__section">
          <h2 className="magic-playground__section-title">Buttons</h2>
          <div className="magic-playground__button-row">
            <MagicButton variant="default">Default</MagicButton>
            <MagicButton variant="outline">Outline</MagicButton>
            <MagicButton variant="ghost">Ghost</MagicButton>
            <MagicButton variant="accent">Accent</MagicButton>
            <MagicButton disabled>Disabled</MagicButton>
          </div>
        </div>

        {/* Inputs */}
        <div className="magic-playground__section">
          <h2 className="magic-playground__section-title">Inputs</h2>
          <div className="magic-playground__inputs-stack">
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
        <div className="magic-playground__section">
          <h2 className="magic-playground__section-title">Badges</h2>
          <div className="magic-playground__badge-row">
            <MagicBadge variant="default">Default</MagicBadge>
            <MagicBadge variant="accent">Accent</MagicBadge>
            <MagicBadge variant="outline">Outline</MagicBadge>
          </div>
        </div>

        {/* Icon Frames */}
        <div className="magic-playground__section">
          <h2 className="magic-playground__section-title">Icon Frames</h2>
          <div className="magic-playground__icon-row">
            <MagicIconFrame size="sm">
              <Package className="icon-md magic-icon" />
            </MagicIconFrame>
            <MagicIconFrame size="md">
              <Wallet className="icon-lg magic-icon" />
            </MagicIconFrame>
            <MagicIconFrame size="lg">
              <Calendar className="icon-xl magic-icon" />
            </MagicIconFrame>
            <MagicIconFrame size="lg">
              <Sparkles className="icon-xl magic-icon" />
            </MagicIconFrame>
          </div>
        </div>

        {/* Tool Tiles */}
        <div className="magic-playground__section">
          <h2 className="magic-playground__section-title">Tool Tiles</h2>
          <div className="magic-playground__tools-grid">
            <MagicToolTile
              icon={<Package className="icon-lg" />}
              title="Sample Tool"
              subtitle="This is a demonstration of the Magic Tool Tile component"
              available={true}
              onOpen={() => alert("Tool opened!")}
            />
            <MagicToolTile
              icon={<Wallet className="icon-lg" />}
              title="Coming Soon Tool"
              subtitle="This tool is not yet available"
              available={false}
              onOpen={() => {}}
            />
          </div>
        </div>

        {/* Current Theme Info */}
        <MagicCard elevation={1} className="playground-section-pad">
          <h3 className="magic-playground__theme-card-title">Theme Info</h3>
          <div className="magic-playground__theme-info-stack">
            <p>Current Theme Mode: <strong className="magic-playground__theme-info-strong">{themeMode}</strong></p>
            <p>Magic Amber Theme: <strong className="magic-playground__theme-info-strong">Active</strong></p>
            <p className="magic-playground__theme-info-note">
              All components in this playground are styled using the Magic Amber Crystal UI system.
              Toggle between dark and light modes to see how the theme adapts.
            </p>
          </div>
        </MagicCard>
      </div>
    </div>
  );
}
