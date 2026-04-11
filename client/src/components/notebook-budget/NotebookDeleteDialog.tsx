import type { TranslationKey } from "@/lib/i18n";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { DeleteTarget } from "@/components/budget/DeleteConfirmDialog";

interface NotebookDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  deleteTarget: DeleteTarget | null;
  onConfirm: () => void;
  t: (key: TranslationKey) => string;
}

export function NotebookDeleteDialog({
  open,
  onOpenChange,
  deleteTarget,
  onConfirm,
  t,
}: NotebookDeleteDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="bg-[var(--nb-surface)] border-[var(--nb-border)]">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-[var(--nb-ink)]">{t("budget.deleteConfirmTitle")}</AlertDialogTitle>
          <AlertDialogDescription className="text-[var(--nb-ink-muted)]">
            {deleteTarget?.type === "account" && t("budget.deleteAccountConfirm")}
            {deleteTarget?.type === "category" && t("budget.deleteCategoryConfirm")}
            {deleteTarget?.type === "subcategory" && t("budget.deleteSubCategoryConfirm")}
            {deleteTarget?.type === "transaction" && t("budget.deleteTransactionConfirm")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="bg-[var(--nb-surface-2)] border-[var(--nb-border)] text-[var(--nb-ink)]">
            {t("common.cancel")}
          </AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} className="bg-red-600 hover:bg-red-700">
            {t("common.delete")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
