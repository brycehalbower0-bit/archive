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
    <div className="min-h-screen p-8 space-y-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <header className="lg-glass lg-elev-2 p-6 rounded-2xl">
          <h1 className="text-4xl font-bold mb-2">Theme Playground</h1>
          <p className="text-muted-foreground">
            Preview Liquid Glass themes in both light and dark modes
          </p>
          
          <div className="mt-6 flex gap-4 flex-wrap">
            <div className="space-y-2">
              <Label>UI Style</Label>
              <Select value={uiStyle} onValueChange={setUIStyle}>
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="default">Default</SelectItem>
                  <SelectItem value="amber-drift">Amber Drift</SelectItem>
                  <SelectItem value="frosted-silence">Frosted Silence</SelectItem>
                  <SelectItem value="petal-bloom">Petal Bloom</SelectItem>
                  <SelectItem value="solar-wave">Solar Wave</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label>Preview Theme</Label>
              <div className="flex gap-2">
                <Button
                  variant={localTheme === 'light' ? 'default' : 'outline'}
                  onClick={() => setLocalTheme('light')}
                >
                  <Sun className="h-4 w-4 mr-2" /> Light
                </Button>
                <Button
                  variant={localTheme === 'dark' ? 'default' : 'outline'}
                  onClick={() => setLocalTheme('dark')}
                >
                  <Moon className="h-4 w-4 mr-2" /> Dark
                </Button>
              </div>
            </div>
          </div>
        </header>

        {/* Preview Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Cards */}
          <Card className="lg-glass lg-elev-1">
            <CardHeader>
              <CardTitle>Elevation 1 Card</CardTitle>
              <CardDescription>Standard card with lg-elev-1</CardDescription>
            </CardHeader>
            <CardContent>
              <p>This is a standard glass card with elevation 1.</p>
              <div className="mt-4 flex gap-2">
                <Badge>Tag 1</Badge>
                <Badge>Tag 2</Badge>
              </div>
            </CardContent>
          </Card>

          <Card className="lg-glass lg-elev-2">
            <CardHeader>
              <CardTitle>Elevation 2 Card</CardTitle>
              <CardDescription>Hero panel with lg-elev-2</CardDescription>
            </CardHeader>
            <CardContent>
              <p>This is a hero panel with elevation 2 for emphasis.</p>
            </CardContent>
          </Card>

          {/* Form Elements */}
          <Card className="lg-glass lg-elev-1">
            <CardHeader>
              <CardTitle>Form Elements</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="demo-input">Input Field</Label>
                <Input id="demo-input" placeholder="Type something..." />
              </div>
              <div className="space-y-2">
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
          <Card className="lg-glass lg-elev-1">
            <CardHeader>
              <CardTitle>Buttons</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2 flex-wrap">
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
