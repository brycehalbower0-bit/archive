import "./TodoListPage.css";
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { usePreferences } from "@/contexts/PreferencesContext";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Plus, Trash2, Edit, CheckSquare, Filter, Loader2 } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Todo } from "@shared/schema";
import { NotebookTodoLayout } from "./components/NotebookTodoLayout";

export default function TodoListPage() {
  const { user } = useAuth();
  const { t, uiStyle } = usePreferences();

  // Notebook theme layout
  if (uiStyle === "notebook") {
    return <NotebookTodoLayout />;
  }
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
      <div className="todo-page__auth-required">
        <Card>
          <CardContent className="todo-page__auth-content">
            <CheckSquare className="todo-page__auth-icon" />
            <h2 style={{ fontSize: "1.25rem", fontWeight: 600, marginBottom: "0.5rem" }}>Authentication Required</h2>
            <p style={{ color: "hsl(var(--muted-foreground))", textAlign: "center" }}>
              Please log in to access the To-Do List.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="todo-page">
      {/* Header */}
      <div className="todo-page__header">
        <div className="todo-page__header-left">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/")}
            aria-label="Back to landing page"
            className="todo-page__back-btn"
          >
            <ArrowLeft className="todo-page__icon-md" />
          </Button>
          <div className="todo-page__icon-badge">
            <CheckSquare className="todo-page__icon-badge-icon" />
          </div>
          <div>
            <h1 className="todo-page__title">To-Do List</h1>
            <p className="todo-page__subtitle">
              Organize tasks, set priorities, and track your progress
            </p>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="todo-page__summary-grid">
        <Card>
          <CardHeader style={{ paddingBottom: "0.5rem" }}>
            <CardTitle style={{ fontSize: "0.875rem", fontWeight: 500 }}>Total Tasks</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="todo-page__stat-value">{todos.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader style={{ paddingBottom: "0.5rem" }}>
            <CardTitle style={{ fontSize: "0.875rem", fontWeight: 500 }}>Active</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="todo-page__stat-value--active">
              {todos.filter(t => !t.completed).length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader style={{ paddingBottom: "0.5rem" }}>
            <CardTitle style={{ fontSize: "0.875rem", fontWeight: 500 }}>Completed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="todo-page__stat-value--completed">
              {todos.filter(t => t.completed).length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Add Task Section */}
      <Card>
        <CardHeader>
          <CardTitle>Add New Task</CardTitle>
          <CardDescription>Create a new task to track</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="todo-page__add-row">
            <Input
              placeholder="Enter task title..."
              value={newTodoTitle}
              onChange={(e) => setNewTodoTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleAddTodo();
                }
              }}
              className="todo-page__add-input"
            />
            <Button onClick={handleAddTodo} disabled={!newTodoTitle.trim()}>
              <Plus className="todo-page__icon-with-gap" />
              Add Task
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Filter className="todo-page__icon-md" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="todo-page__filters-row">
            <div className="todo-page__filter-group">
              <label className="todo-page__filter-label">Status</label>
              <Select value={filter} onValueChange={(v: 'all' | 'active' | 'completed') => setFilter(v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Tasks</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="todo-page__filter-group">
              <label className="todo-page__filter-label">Priority</label>
              <Select value={priorityFilter} onValueChange={(v: 'all' | 'high' | 'medium' | 'low') => setPriorityFilter(v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priorities</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tasks List */}
      <Card>
        <CardHeader>
          <CardTitle>Tasks</CardTitle>
          <CardDescription>
            {filteredTodos.length === 0
              ? "No tasks found. Add a new task to get started!"
              : `Showing ${filteredTodos.length} task${filteredTodos.length !== 1 ? 's' : ''}`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="todo-page__loading">
              <Loader2 className="todo-page__loading-icon animate-spin" />
            </div>
          ) : filteredTodos.length === 0 ? (
            <div className="todo-page__empty">
              <CheckSquare className="todo-page__empty-icon todo-page__icon-xl" />
              <p className="todo-page__empty-text">
                {filter === 'all' ? "No tasks yet. Add your first task above!" : "No tasks match your filters."}
              </p>
            </div>
          ) : (
            <div className="todo-page__task-list">
              {filteredTodos.map((todo) => (
                <Card key={todo.id} className={todo.completed ? "todo-page__task-card--completed" : ""}>
                  <CardContent className="todo-page__task-content">
                    <div className="todo-page__task-row">
                      <Checkbox
                        checked={todo.completed}
                        onCheckedChange={() => handleToggleTodo(todo)}
                        className="todo-page__task-checkbox"
                      />
                      <div className="todo-page__task-body">
                        <div className="todo-page__task-title-row">
                          <h3 className={todo.completed ? "todo-page__task-title--done" : "todo-page__task-title"}>
                            {todo.title}
                          </h3>
                          <Badge
                            variant={
                              todo.priority === 'high' ? 'destructive' :
                              todo.priority === 'medium' ? 'default' :
                              'secondary'
                            }
                            className="todo-page__task-badge"
                          >
                            {todo.priority}
                          </Badge>
                        </div>
                        {todo.description && (
                          <p className="todo-page__task-description">{todo.description}</p>
                        )}
                        {todo.dueDate && (
                          <p className="todo-page__task-due">
                            Due: {new Date(todo.dueDate).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                      <div className="todo-page__task-actions">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditTodo(todo)}
                        >
                          <Edit className="todo-page__icon-sm" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteTodo(todo.id)}
                          className="todo-page__task-delete"
                        >
                          <Trash2 className="todo-page__icon-sm" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Todo Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={(open) => {
        setEditDialogOpen(open);
        if (!open) {
          setEditingTodo(null);
          setTodoForm({ title: "", description: "", priority: 'medium', dueDate: "", completed: false });
        }
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Task</DialogTitle>
            <DialogDescription>Update task details</DialogDescription>
          </DialogHeader>
          <div className="todo-page__dialog-fields">
            <div className="todo-page__dialog-field">
              <Label htmlFor="edit-title">Title *</Label>
              <Input
                id="edit-title"
                value={todoForm.title}
                onChange={(e) => setTodoForm({ ...todoForm, title: e.target.value })}
                placeholder="Task title"
              />
            </div>
            <div className="todo-page__dialog-field">
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                value={todoForm.description}
                onChange={(e) => setTodoForm({ ...todoForm, description: e.target.value })}
                placeholder="Task description"
                rows={3}
              />
            </div>
            <div className="todo-page__dialog-field">
              <Label htmlFor="edit-priority">Priority</Label>
              <Select
                value={todoForm.priority}
                onValueChange={(v: 'low' | 'medium' | 'high') => setTodoForm({ ...todoForm, priority: v })}
              >
                <SelectTrigger id="edit-priority">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="todo-page__dialog-field">
              <Label htmlFor="edit-dueDate">Due Date</Label>
              <Input
                id="edit-dueDate"
                type="date"
                value={todoForm.dueDate}
                onChange={(e) => setTodoForm({ ...todoForm, dueDate: e.target.value })}
              />
            </div>
            <div className="todo-page__dialog-checkbox-row">
              <Checkbox
                id="edit-completed"
                checked={todoForm.completed}
                onCheckedChange={(checked) => setTodoForm({ ...todoForm, completed: checked === true })}
              />
              <Label htmlFor="edit-completed">Completed</Label>
            </div>
            <Button onClick={handleUpdateTodo} className="todo-page__dialog-submit" disabled={!todoForm.title.trim()}>
              Update Task
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
