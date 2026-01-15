import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { insertItemSchema } from "@shared/schema";
import { useCreateItem, useUpdateItem } from "@/hooks/use-items";
import { type Item } from "@shared/schema";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

// Frontend schema extends DB schema to handle tags as string first
const formSchema = insertItemSchema.extend({
  tagsString: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

interface ItemFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  itemToEdit?: Item | null;
}

export function ItemFormModal({ open, onOpenChange, itemToEdit }: ItemFormModalProps) {
  const createItem = useCreateItem();
  const updateItem = useUpdateItem();
  
  const isEditing = !!itemToEdit;
  const isPending = createItem.isPending || updateItem.isPending;

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      userAssignedId: "",
      name: "",
      description: "",
      quantity: 0,
      tags: [],
      tagsString: "",
    },
  });

  useEffect(() => {
    if (itemToEdit) {
      form.reset({
        userAssignedId: itemToEdit.userAssignedId,
        name: itemToEdit.name,
        description: itemToEdit.description || "",
        quantity: itemToEdit.quantity,
        tags: itemToEdit.tags || [],
        tagsString: itemToEdit.tags?.join(", ") || "",
      });
    } else {
      form.reset({
        userAssignedId: "",
        name: "",
        description: "",
        quantity: 0,
        tags: [],
        tagsString: "",
      });
    }
  }, [itemToEdit, form, open]);

  const onSubmit = (values: FormValues) => {
    // Convert tags string to array
    const tagsArray = values.tagsString 
      ? values.tagsString.split(",").map(t => t.trim()).filter(Boolean)
      : [];

    const payload = {
      ...values,
      tags: tagsArray,
      // Ensure description is null if empty string to match DB preference if needed, or keep string
      description: values.description || null, 
    };

    if (isEditing && itemToEdit) {
      updateItem.mutate(
        { id: itemToEdit.id, ...payload },
        { onSuccess: () => onOpenChange(false) }
      );
    } else {
      createItem.mutate(payload, { onSuccess: () => onOpenChange(false) });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] rounded-2xl bg-white/95 backdrop-blur-xl dark:bg-zinc-900/95 border-none shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-2xl font-display font-bold bg-gradient-to-br from-foreground to-foreground/70 bg-clip-text text-transparent">
            {isEditing ? "Edit Item" : "Add New Item"}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground/80">
            {isEditing ? "Modify the details of your inventory item." : "Fill in the details to track a new item."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5 py-4">
            
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="userAssignedId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">ID / SKU</FormLabel>
                    <FormControl>
                      <Input placeholder="SKU-123" data-testid="input-item-id" {...field} className="glass-input rounded-xl" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="quantity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Quantity</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        data-testid="input-quantity"
                        {...field} 
                        onChange={e => field.onChange(parseInt(e.target.value) || 0)}
                        className="glass-input rounded-xl"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Item Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Mechanical Keyboard" data-testid="input-item-name" {...field} className="glass-input rounded-xl" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Description</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Enter details about this item..." 
                      data-testid="input-description"
                      className="resize-none glass-input rounded-xl min-h-[80px]" 
                      {...field}
                      value={field.value ?? ''}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="tagsString"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Tags</FormLabel>
                  <FormControl>
                    <Input placeholder="electronics, office, urgent" data-testid="input-tags" {...field} className="glass-input rounded-xl" />
                  </FormControl>
                  <p className="text-[10px] text-muted-foreground">Separate tags with commas</p>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter className="gap-2 sm:gap-0 pt-2">
              <Button type="button" variant="ghost" data-testid="button-cancel" onClick={() => onOpenChange(false)} className="rounded-xl hover:bg-muted/50">
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={isPending}
                data-testid="button-save"
                className="rounded-xl px-6 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all duration-300"
              >
                {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isEditing ? "Save Changes" : "Create Item"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
