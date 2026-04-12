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
import "./DeleteConfirmDialog.css";

export type DeleteTarget = {
  type: "account" | "category" | "subcategory" | "transaction";
  id: number;
  name?: string;
};

interface DeleteConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  deleteTarget: DeleteTarget | null;
  onConfirm: () => void;
  t: (key: TranslationKey) => string;
}

export function DeleteConfirmDialog({
  open,
  onOpenChange,
  deleteTarget,
  onConfirm,
  t,
}: DeleteConfirmDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("budget.deleteConfirmTitle")}</AlertDialogTitle>
          <AlertDialogDescription>
            {deleteTarget?.type === "account" && t("budget.deleteAccountConfirm")}
            {deleteTarget?.type === "category" && t("budget.deleteCategoryConfirm")}
            {deleteTarget?.type === "subcategory" && t("budget.deleteSubCategoryConfirm")}
            {deleteTarget?.type === "transaction" && t("budget.deleteTransactionConfirm")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} className="delete-confirm-dialog__action">
            {t("common.delete")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
