import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sun, Moon } from 'lucide-react';
import "./ThemePlaygroundPage.css";

export default function ThemePlaygroundPage() {
  const { user } = useAuth();
  const { uiStyle, setUIStyle } = usePreferences();
  const [localTheme, setLocalTheme] = useState<'light' | 'dark'>('light');

  // Only accessible to tester/admin
  if (!user || (user.role !== 'tester' && user.role !== 'admin')) {
    return null;
  }

  // Temporarily toggle dark class on html for preview
  useEffect(() => {
    const html = document.documentElement;
    if (localTheme === 'dark') {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
    return () => {
      // Restore original state on unmount (but don't change user's actual preference)
      // Actually, don't restore - let user's preference handle it
    };
  }, [localTheme]);

  return (
    <div className="theme-playground">
      <div className="theme-playground__inner">
        <header className="theme-playground__header">
          <h1 className="theme-playground__header-title">Theme Playground</h1>
          <p className="theme-playground__header-subtitle">
            Preview themes in both light and dark modes
          </p>

          <div className="theme-playground__controls">
            <div className="theme-playground__control-group">
              <Label>UI Style</Label>
              <Select value={uiStyle} onValueChange={setUIStyle}>
                <SelectTrigger className="theme-playground__select-trigger">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="default">Default</SelectItem>
                  <SelectItem value="notebook">Notebook</SelectItem>
                  <SelectItem value="magic-amber">Magic Amber Crystal</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="theme-playground__control-group">
              <Label>Preview Theme</Label>
              <div className="theme-playground__theme-btns">
                <Button
                  variant={localTheme === 'light' ? 'default' : 'outline'}
                  onClick={() => setLocalTheme('light')}
                >
                  <Sun className="icon-xs" /> Light
                </Button>
                <Button
                  variant={localTheme === 'dark' ? 'default' : 'outline'}
                  onClick={() => setLocalTheme('dark')}
                >
                  <Moon className="icon-xs" /> Dark
                </Button>
              </div>
            </div>
          </div>
        </header>

        {/* Preview Grid */}
        <div className="theme-playground__grid">
          {/* Cards */}
          <Card>
            <CardHeader>
              <CardTitle>Standard Card</CardTitle>
              <CardDescription>Default card styling</CardDescription>
            </CardHeader>
            <CardContent>
              <p>This is a standard card.</p>
              <div className="theme-playground__card-badges">
                <Badge>Tag 1</Badge>
                <Badge>Tag 2</Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Hero Card</CardTitle>
              <CardDescription>Card for emphasis</CardDescription>
            </CardHeader>
            <CardContent>
              <p>This is a hero panel card.</p>
            </CardContent>
          </Card>

          {/* Form Elements */}
          <Card>
            <CardHeader>
              <CardTitle>Form Elements</CardTitle>
            </CardHeader>
            <CardContent className="theme-playground__stack-lg">
              <div className="theme-playground__stack-sm">
                <Label htmlFor="demo-input">Input Field</Label>
                <Input id="demo-input" placeholder="Type something..." />
              </div>
              <div className="theme-playground__stack-sm">
                <Label htmlFor="demo-select">Select</Label>
                <Select>
                  <SelectTrigger id="demo-select">
                    <SelectValue placeholder="Choose..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">Option 1</SelectItem>
                    <SelectItem value="2">Option 2</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Buttons */}
          <Card>
            <CardHeader>
              <CardTitle>Buttons</CardTitle>
            </CardHeader>
            <CardContent className="theme-playground__stack-lg">
              <div className="theme-playground__card-buttons">
                <Button>Primary</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="secondary">Secondary</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
