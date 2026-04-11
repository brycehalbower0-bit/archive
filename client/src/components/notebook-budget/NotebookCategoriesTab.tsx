import { TabsContent } from "@/components/ui/tabs";
import { NotebookPanel } from "@/ui/notebook";

interface NotebookCategoriesTabProps {
  t: (key: string) => string;
}

export function NotebookCategoriesTab({ t }: NotebookCategoriesTabProps) {
  return (
    <TabsContent value="categories" className="space-y-4">
      <NotebookPanel elevation={1}>
        <h2 className="text-2xl font-bold text-[var(--nb-ink)] mb-4">Categories</h2>
        <p className="text-sm text-[var(--nb-ink-muted)] mb-4">Manage categories and sub-categories</p>
        {/* Category management UI would go here - similar structure to accounts */}
        <div className="text-center py-8 text-[var(--nb-ink-muted)]">
          Category management UI (full implementation continues...)
        </div>
      </NotebookPanel>
    </TabsContent>
  );
}
