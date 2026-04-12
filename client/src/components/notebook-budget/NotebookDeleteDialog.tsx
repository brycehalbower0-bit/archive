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
import "./NotebookDeleteDialog.css";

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
      <AlertDialogContent className="nb-delete-dialog__content">
        <AlertDialogHeader>
          <AlertDialogTitle className="nb-delete-dialog__title">{t("budget.deleteConfirmTitle")}</AlertDialogTitle>
          <AlertDialogDescription className="nb-delete-dialog__description">
            {deleteTarget?.type === "account" && t("budget.deleteAccountConfirm")}
            {deleteTarget?.type === "category" && t("budget.deleteCategoryConfirm")}
            {deleteTarget?.type === "subcategory" && t("budget.deleteSubCategoryConfirm")}
            {deleteTarget?.type === "transaction" && t("budget.deleteTransactionConfirm")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="nb-delete-dialog__cancel">
            {t("common.cancel")}
          </AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} className="nb-delete-dialog__action">
            {t("common.delete")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
