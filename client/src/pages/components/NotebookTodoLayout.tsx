import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { usePreferences } from "@/contexts/PreferencesContext";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { cn } from "@/lib/utils";
import "./NotebookTodoLayout.css";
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
        <div className="nb-todo-auth-wrapper">
          <NotebookPanel elevation={2}>
            <div className="nb-todo-auth-center">
              <CheckSquare className="nb-todo-auth-icon" />
              <h2 className="nb-todo-auth-title">Authentication Required</h2>
              <p className="nb-todo-auth-desc">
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
      <div className="nb-todo-page">
        <div className="nb-todo-container">
          {/* Header */}
          <NotebookPanel elevation={2}>
            <div className="nb-todo-header-row">
              <NotebookButton variant="outline" onClick={() => navigate("/")} className="nb-todo-back-btn">
                <ArrowLeft className="nb-todo-back-icon" />
              </NotebookButton>
              <CheckSquare className="nb-todo-header-icon" />
              <div>
                <h1 className="nb-todo-title">To-Do List</h1>
                <p className="nb-todo-subtitle">
                  Organize tasks, set priorities, and track your progress
                </p>
              </div>
            </div>
          </NotebookPanel>

          {/* Summary Cards */}
          <div className="nb-todo-summary-grid">
            <NotebookCard elevation={1} className="nb-pasted">
              <div className="nb-todo-summary-card-inner">
                <h3 className="nb-todo-summary-label">Total Tasks</h3>
                <div className="nb-todo-summary-count">{todos.length}</div>
              </div>
            </NotebookCard>
            <NotebookCard elevation={1} className="nb-pasted">
              <div className="nb-todo-summary-card-inner">
                <h3 className="nb-todo-summary-label">Active</h3>
                <div className="nb-todo-summary-count--active">
                  {todos.filter(t => !t.completed).length}
                </div>
              </div>
            </NotebookCard>
            <NotebookCard elevation={1} className="nb-pasted">
              <div className="nb-todo-summary-card-inner">
                <h3 className="nb-todo-summary-label">Completed</h3>
                <div className="nb-todo-summary-count--done">
                  {todos.filter(t => t.completed).length}
                </div>
              </div>
            </NotebookCard>
          </div>

          {/* Add Task Section */}
          <NotebookPanel elevation={1}>
            <h2 className="nb-todo-add-title">Add New Task</h2>
            <div className="nb-todo-add-row">
              <NotebookInput
                placeholder="Enter task title..."
                value={newTodoTitle}
                onChange={(e) => setNewTodoTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleAddTodo();
                  }
                }}
                className="nb-todo-add-input"
              />
              <NotebookButton onClick={handleAddTodo} disabled={!newTodoTitle.trim()}>
                <Plus className="nb-todo-add-btn-icon" />
                Add Task
              </NotebookButton>
            </div>
          </NotebookPanel>

          {/* Filters */}
          <NotebookPanel elevation={1}>
            <h2 className="nb-todo-filters-title">
              <Filter className="nb-todo-filters-icon" />
              Filters
            </h2>
            <div className="nb-todo-filters-row">
              <div className="nb-todo-filter-group">
                <Label className="nb-todo-filter-label">Status</Label>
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
              <div className="nb-todo-filter-group">
                <Label className="nb-todo-filter-label">Priority</Label>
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
            <h2 className="nb-todo-tasks-title">Tasks</h2>
            <p className="nb-todo-tasks-count">
              {filteredTodos.length === 0
                ? "No tasks found. Add a new task to get started!"
                : `Showing ${filteredTodos.length} task${filteredTodos.length !== 1 ? 's' : ''}`}
            </p>
            {isLoading ? (
              <div className="nb-todo-loading-center">
                <Loader2 className="nb-todo-loading-spinner" />
              </div>
            ) : filteredTodos.length === 0 ? (
              <div className="nb-todo-empty-center">
                <CheckSquare className="nb-todo-empty-icon" />
                <p className="nb-todo-empty-text">
                  {filter === 'all' ? "No tasks yet. Add your first task above!" : "No tasks match your filters."}
                </p>
              </div>
            ) : (
              <div className="nb-todo-list">
                {filteredTodos.map((todo) => (
                  <NotebookCard key={todo.id} elevation={0} className={cn("nb-pasted", todo.completed && "nb-todo-card--completed")}>
                    <div className="nb-todo-card-inner">
                      <div className="nb-todo-card-row">
                        <Checkbox
                          checked={todo.completed}
                          onCheckedChange={() => handleToggleTodo(todo)}
                          className="nb-todo-checkbox"
                        />
                        <div className="nb-todo-card-body">
                          <div className="nb-todo-card-title-row">
                            <h3 className={todo.completed ? 'nb-todo-card-title--done' : 'nb-todo-card-title'}>
                              {todo.title}
                            </h3>
                            <NotebookBadge
                              variant={todo.priority === 'high' ? 'accent' : 'outline'}
                              className="nb-todo-badge-xs"
                            >
                              {todo.priority}
                            </NotebookBadge>
                          </div>
                          {todo.description && (
                            <p className="nb-todo-description">{todo.description}</p>
                          )}
                          {todo.dueDate && (
                            <p className="nb-todo-due-date">
                              Due: {new Date(todo.dueDate).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                        <div className="nb-todo-card-actions">
                          <NotebookButton variant="outline" onClick={() => handleEditTodo(todo)} className="nb-todo-action-btn">
                            <Edit className="nb-todo-action-icon" />
                          </NotebookButton>
                          <NotebookButton variant="outline" onClick={() => handleDeleteTodo(todo.id)} className="nb-todo-action-btn--delete">
                            <Trash2 className="nb-todo-action-icon" />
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
              <div className="nb-todo-dialog-fields">
                <div className="nb-todo-field-group">
                  <Label htmlFor="edit-title" className="text-[var(--nb-ink)]">Title *</Label>
                  <NotebookInput
                    id="edit-title"
                    value={todoForm.title}
                    onChange={(e) => setTodoForm({ ...todoForm, title: e.target.value })}
                    placeholder="Task title"
                  />
                </div>
                <div className="nb-todo-field-group">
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
                <div className="nb-todo-field-group">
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
                <div className="nb-todo-field-group">
                  <Label htmlFor="edit-dueDate" className="text-[var(--nb-ink)]">Due Date</Label>
                  <NotebookInput
                    id="edit-dueDate"
                    type="date"
                    value={todoForm.dueDate}
                    onChange={(e) => setTodoForm({ ...todoForm, dueDate: e.target.value })}
                  />
                </div>
                <div className="nb-todo-completed-row">
                  <Checkbox
                    id="edit-completed"
                    checked={todoForm.completed}
                    onCheckedChange={(checked) => setTodoForm({ ...todoForm, completed: checked === true })}
                  />
                  <Label htmlFor="edit-completed" className="text-[var(--nb-ink)]">Completed</Label>
                </div>
                <NotebookButton onClick={handleUpdateTodo} className="nb-todo-update-btn" disabled={!todoForm.title.trim()}>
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
