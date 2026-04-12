import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { usePreferences } from "@/contexts/PreferencesContext";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Plus, Trash2, Edit, CheckSquare, Filter, Loader2 } from "lucide-react";
import type { Todo } from "@shared/schema";
import {
  NotebookPage,
  NotebookPanel,
  NotebookCard,
  NotebookButton,
  NotebookBadge,
  NotebookInput,
} from "@/ui/notebook";

export function NotebookTodoLayout() {
  const { user } = useAuth();
  const { t } = usePreferences();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  
  const [todos, setTodos] = useState<Todo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all');
  const [newTodoTitle, setNewTodoTitle] = useState("");
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null);
  const [todoForm, setTodoForm] = useState({
    title: "",
    description: "",
    priority: 'medium' as 'low' | 'medium' | 'high',
    dueDate: "",
    completed: false,
  });

  useEffect(() => {
    if (user) {
      loadTodos();
    } else {
      setIsLoading(false);
    }
  }, [user]);

  const loadTodos = async () => {
    if (!user) return;
    try {
      setIsLoading(true);
      const res = await apiRequest("GET", "/api/todos");
      const data = await res.json();
      setTodos(data);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "Failed to load todos",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const filteredTodos = todos.filter(todo => {
    if (filter === 'active' && todo.completed) return false;
    if (filter === 'completed' && !todo.completed) return false;
    if (priorityFilter !== 'all' && todo.priority !== priorityFilter) return false;
    return true;
  });

  const handleAddTodo = async () => {
    if (!newTodoTitle.trim()) return;
    try {
      const res = await apiRequest("POST", "/api/todos", {
        title: newTodoTitle.trim(),
        description: null,
        priority: 'medium',
        dueDate: null,
        completed: false,
      });
      const newTodo = await res.json();
      setTodos([...todos, newTodo]);
      setNewTodoTitle("");
      toast({ title: "Success", description: "Task created successfully" });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "Failed to create task",
        variant: "destructive",
      });
    }
  };

  const handleToggleTodo = async (todo: Todo) => {
    try {
      const res = await apiRequest("PUT", `/api/todos/${todo.id}`, {
        completed: !todo.completed,
      });
      const updated = await res.json();
      setTodos(todos.map(t => t.id === todo.id ? updated : t));
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "Failed to update task",
        variant: "destructive",
      });
    }
  };

  const handleEditTodo = (todo: Todo) => {
    setEditingTodo(todo);
    setTodoForm({
      title: todo.title,
      description: todo.description || "",
      priority: todo.priority,
      dueDate: todo.dueDate ? todo.dueDate.split('T')[0] : "",
      completed: todo.completed,
    });
    setEditDialogOpen(true);
  };

  const handleUpdateTodo = async () => {
    if (!editingTodo || !todoForm.title.trim()) return;
    try {
      const res = await apiRequest("PUT", `/api/todos/${editingTodo.id}`, {
        title: todoForm.title.trim(),
        description: todoForm.description || null,
        priority: todoForm.priority,
        dueDate: todoForm.dueDate || null,
        completed: todoForm.completed,
      });
      const updated = await res.json();
      setTodos(todos.map(t => t.id === editingTodo.id ? updated : t));
      setEditDialogOpen(false);
      setEditingTodo(null);
      toast({ title: "Success", description: "Task updated successfully" });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "Failed to update task",
        variant: "destructive",
      });
    }
  };

  const handleDeleteTodo = async (id: number) => {
    try {
      await apiRequest("DELETE", `/api/todos/${id}`);
      setTodos(todos.filter(todo => todo.id !== id));
      toast({ title: "Success", description: "Task deleted successfully" });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "Failed to delete task",
        variant: "destructive",
      });
    }
  };

  if (!user) {
    return (
      <NotebookPage>
        <div className="p-6 sm:p-12">
          <NotebookPanel elevation={2}>
            <div className="flex flex-col items-center justify-center py-12">
              <CheckSquare className="h-12 w-12 text-[var(--nb-ink-muted)] mb-4" />
              <h2 className="text-xl font-semibold mb-2 text-[var(--nb-ink)]">Authentication Required</h2>
              <p className="text-[var(--nb-ink-muted)] text-center">
                Please log in to access the To-Do List.
              </p>
            </div>
          </NotebookPanel>
        </div>
      </NotebookPage>
    );
  }

  return (
    <NotebookPage>
      <div className="min-h-screen p-6 sm:p-12">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Header */}
          <NotebookPanel elevation={2}>
            <div className="flex items-center gap-4">
              <NotebookButton variant="outline" onClick={() => navigate("/")} className="h-9 w-9 p-0">
                <ArrowLeft className="h-5 w-5" />
              </NotebookButton>
              <CheckSquare className="h-8 w-8 text-[var(--nb-ink)]" />
              <div>
                <h1 className="text-3xl font-bold text-[var(--nb-ink)]">To-Do List</h1>
                <p className="text-sm text-[var(--nb-ink-muted)]">
                  Organize tasks, set priorities, and track your progress
                </p>
              </div>
            </div>
          </NotebookPanel>

          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <NotebookCard elevation={1} className="nb-pasted">
              <div className="p-4">
                <h3 className="text-sm font-medium text-[var(--nb-ink)] mb-2">Total Tasks</h3>
                <div className="text-2xl font-bold text-[var(--nb-ink)]">{todos.length}</div>
              </div>
            </NotebookCard>
            <NotebookCard elevation={1} className="nb-pasted">
              <div className="p-4">
                <h3 className="text-sm font-medium text-[var(--nb-ink)] mb-2">Active</h3>
                <div className="text-2xl font-bold text-blue-600">
                  {todos.filter(t => !t.completed).length}
                </div>
              </div>
            </NotebookCard>
            <NotebookCard elevation={1} className="nb-pasted">
              <div className="p-4">
                <h3 className="text-sm font-medium text-[var(--nb-ink)] mb-2">Completed</h3>
                <div className="text-2xl font-bold text-green-600">
                  {todos.filter(t => t.completed).length}
                </div>
              </div>
            </NotebookCard>
          </div>

          {/* Add Task Section */}
          <NotebookPanel elevation={1}>
            <h2 className="text-xl font-bold text-[var(--nb-ink)] mb-4">Add New Task</h2>
            <div className="flex gap-2">
              <NotebookInput
                placeholder="Enter task title..."
                value={newTodoTitle}
                onChange={(e) => setNewTodoTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleAddTodo();
                  }
                }}
                className="flex-1"
              />
              <NotebookButton onClick={handleAddTodo} disabled={!newTodoTitle.trim()}>
                <Plus className="h-4 w-4 mr-2" />
                Add Task
              </NotebookButton>
            </div>
          </NotebookPanel>

          {/* Filters */}
          <NotebookPanel elevation={1}>
            <h2 className="text-xl font-bold text-[var(--nb-ink)] mb-4 flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Filters
            </h2>
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <Label className="text-sm font-medium mb-2 block text-[var(--nb-ink)]">Status</Label>
                <Select value={filter} onValueChange={(v: 'all' | 'active' | 'completed') => setFilter(v)}>
                  <SelectTrigger className="bg-[var(--nb-surface)] border-[var(--nb-border)]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[var(--nb-surface)] border-[var(--nb-border)]">
                    <SelectItem value="all">All Tasks</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex-1">
                <Label className="text-sm font-medium mb-2 block text-[var(--nb-ink)]">Priority</Label>
                <Select value={priorityFilter} onValueChange={(v: 'all' | 'high' | 'medium' | 'low') => setPriorityFilter(v)}>
                  <SelectTrigger className="bg-[var(--nb-surface)] border-[var(--nb-border)]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[var(--nb-surface)] border-[var(--nb-border)]">
                    <SelectItem value="all">All Priorities</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </NotebookPanel>

          {/* Tasks List */}
          <NotebookPanel elevation={1}>
            <h2 className="text-xl font-bold text-[var(--nb-ink)] mb-4">Tasks</h2>
            <p className="text-sm text-[var(--nb-ink-muted)] mb-4">
              {filteredTodos.length === 0 
                ? "No tasks found. Add a new task to get started!" 
                : `Showing ${filteredTodos.length} task${filteredTodos.length !== 1 ? 's' : ''}`}
            </p>
            {isLoading ? (
              <div className="text-center py-12">
                <Loader2 className="h-8 w-8 mx-auto animate-spin text-[var(--nb-ink-muted)]" />
              </div>
            ) : filteredTodos.length === 0 ? (
              <div className="text-center py-12 space-y-2">
                <CheckSquare className="h-12 w-12 mx-auto text-[var(--nb-ink-muted)]/50" />
                <p className="text-[var(--nb-ink-muted)]">
                  {filter === 'all' ? "No tasks yet. Add your first task above!" : "No tasks match your filters."}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredTodos.map((todo) => (
                  <NotebookCard key={todo.id} elevation={0} className={cn("nb-pasted", todo.completed && "opacity-60")}>
                    <div className="p-4">
                      <div className="flex items-start gap-3">
                        <Checkbox
                          checked={todo.completed}
                          onCheckedChange={() => handleToggleTodo(todo)}
                          className="mt-1"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className={cn("font-semibold text-[var(--nb-ink)]", todo.completed && 'line-through text-[var(--nb-ink-muted)]')}>
                              {todo.title}
                            </h3>
                            <NotebookBadge 
                              variant={todo.priority === 'high' ? 'accent' : 'outline'}
                              className="text-xs"
                            >
                              {todo.priority}
                            </NotebookBadge>
                          </div>
                          {todo.description && (
                            <p className="text-sm text-[var(--nb-ink-muted)]">{todo.description}</p>
                          )}
                          {todo.dueDate && (
                            <p className="text-xs text-[var(--nb-ink-muted)] mt-1">
                              Due: {new Date(todo.dueDate).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <NotebookButton variant="outline" onClick={() => handleEditTodo(todo)} className="h-8 w-8 p-0">
                            <Edit className="h-4 w-4" />
                          </NotebookButton>
                          <NotebookButton variant="outline" onClick={() => handleDeleteTodo(todo.id)} className="h-8 w-8 p-0 text-red-600">
                            <Trash2 className="h-4 w-4" />
                          </NotebookButton>
                        </div>
                      </div>
                    </div>
                  </NotebookCard>
                ))}
              </div>
            )}
          </NotebookPanel>

          {/* Edit Todo Dialog */}
          <Dialog open={editDialogOpen} onOpenChange={(open) => {
            setEditDialogOpen(open);
            if (!open) {
              setEditingTodo(null);
              setTodoForm({ title: "", description: "", priority: 'medium', dueDate: "", completed: false });
            }
          }}>
            <DialogContent className="bg-[var(--nb-surface)] border-2 border-[var(--nb-border)]">
              <DialogHeader>
                <DialogTitle className="text-[var(--nb-ink)]">Edit Task</DialogTitle>
                <DialogDescription className="text-[var(--nb-ink-muted)]">Update task details</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-title" className="text-[var(--nb-ink)]">Title *</Label>
                  <NotebookInput
                    id="edit-title"
                    value={todoForm.title}
                    onChange={(e) => setTodoForm({ ...todoForm, title: e.target.value })}
                    placeholder="Task title"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-description" className="text-[var(--nb-ink)]">Description</Label>
                  <Textarea
                    id="edit-description"
                    value={todoForm.description}
                    onChange={(e) => setTodoForm({ ...todoForm, description: e.target.value })}
                    placeholder="Task description"
                    rows={3}
                    className="bg-[var(--nb-surface)] border-2 border-[var(--nb-border)] text-[var(--nb-ink)]"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-priority" className="text-[var(--nb-ink)]">Priority</Label>
                  <Select
                    value={todoForm.priority}
                    onValueChange={(v: 'low' | 'medium' | 'high') => setTodoForm({ ...todoForm, priority: v })}
                  >
                    <SelectTrigger id="edit-priority" className="bg-[var(--nb-surface)] border-[var(--nb-border)]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-[var(--nb-surface)] border-[var(--nb-border)]">
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-dueDate" className="text-[var(--nb-ink)]">Due Date</Label>
                  <NotebookInput
                    id="edit-dueDate"
                    type="date"
                    value={todoForm.dueDate}
                    onChange={(e) => setTodoForm({ ...todoForm, dueDate: e.target.value })}
                  />
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="edit-completed"
                    checked={todoForm.completed}
                    onCheckedChange={(checked) => setTodoForm({ ...todoForm, completed: checked === true })}
                  />
                  <Label htmlFor="edit-completed" className="text-[var(--nb-ink)]">Completed</Label>
                </div>
                <NotebookButton onClick={handleUpdateTodo} className="w-full" disabled={!todoForm.title.trim()}>
                  Update Task
                </NotebookButton>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </NotebookPage>
  );
}
