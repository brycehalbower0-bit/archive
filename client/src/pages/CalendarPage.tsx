import "./CalendarPage.css";
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { usePreferences } from "@/contexts/PreferencesContext";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar as CalendarIcon, ArrowLeft, Plus, ChevronLeft, ChevronRight, CalendarDays, Loader2, Trash2, Edit } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, isSameMonth, isSameDay, addMonths, subMonths, parseISO } from "date-fns";
import type { CalendarEvent } from "@shared/schema";
import { NotebookCalendarLayout } from "./components/NotebookCalendarLayout";

export default function CalendarPage() {
  const { user } = useAuth();
  const { t, uiStyle } = usePreferences();

  // Notebook theme layout
  if (uiStyle === "notebook") {
    return <NotebookCalendarLayout />;
  }
  const { toast } = useToast();
  const [, navigate] = useLocation();

  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [eventDialogOpen, setEventDialogOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [eventForm, setEventForm] = useState({
    title: "",
    description: "",
    date: new Date().toISOString().split('T')[0],
    time: "",
  });

  useEffect(() => {
    if (user) {
      loadEvents();
    } else {
      setIsLoading(false);
    }
  }, [user]);

  const loadEvents = async () => {
    if (!user) return;
    try {
      setIsLoading(true);
      // Load events for current month
      const monthStart = startOfMonth(currentDate).toISOString().split('T')[0];
      const monthEnd = endOfMonth(currentDate).toISOString().split('T')[0];
      const res = await apiRequest("GET", `/api/calendar/events?startDate=${monthStart}&endDate=${monthEnd}`);
      const data = await res.json();
      setEvents(data);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "Failed to load events",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadEvents();
    }
  }, [currentDate, user]);

  const getEventsForDate = (date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    return events.filter(event => event.date === dateStr);
  };

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const calendarStart = startOfWeek(monthStart);
  const calendarEnd = endOfWeek(monthEnd);

  const days = [];
  let day = calendarStart;
  while (day <= calendarEnd) {
    days.push(day);
    day = addDays(day, 1);
  }

  const previousMonth = () => {
    setCurrentDate(subMonths(currentDate, 1));
  };

  const nextMonth = () => {
    setCurrentDate(addMonths(currentDate, 1));
  };

  const handleCreateEvent = () => {
    setEditingEvent(null);
    setEventForm({
      title: "",
      description: "",
      date: selectedDate ? format(selectedDate, 'yyyy-MM-dd') : new Date().toISOString().split('T')[0],
      time: "",
    });
    setEventDialogOpen(true);
  };

  const handleEditEvent = (event: CalendarEvent) => {
    setEditingEvent(event);
    setEventForm({
      title: event.title,
      description: event.description || "",
      date: event.date,
      time: event.time || "",
    });
    setEventDialogOpen(true);
  };

  const handleSaveEvent = async () => {
    if (!eventForm.title.trim()) return;
    try {
      if (editingEvent) {
        const res = await apiRequest("PUT", `/api/calendar/events/${editingEvent.id}`, {
          title: eventForm.title.trim(),
          description: eventForm.description || null,
          date: eventForm.date,
          time: eventForm.time || null,
        });
        const updated = await res.json();
        setEvents(events.map(e => e.id === editingEvent.id ? updated : e));
        toast({ title: "Success", description: "Event updated successfully" });
      } else {
        const res = await apiRequest("POST", "/api/calendar/events", {
          title: eventForm.title.trim(),
          description: eventForm.description || null,
          date: eventForm.date,
          time: eventForm.time || null,
        });
        const newEvent = await res.json();
        setEvents([...events, newEvent]);
        toast({ title: "Success", description: "Event created successfully" });
      }
      setEventDialogOpen(false);
      setEditingEvent(null);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "Failed to save event",
        variant: "destructive",
      });
    }
  };

  const handleDeleteEvent = async (id: number) => {
    try {
      await apiRequest("DELETE", `/api/calendar/events/${id}`);
      setEvents(events.filter(e => e.id !== id));
      toast({ title: "Success", description: "Event deleted successfully" });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "Failed to delete event",
        variant: "destructive",
      });
    }
  };

  if (!user) {
    return (
      <div className="calendar-auth-wrapper">
        <Card>
          <CardContent className="calendar-auth-content">
            <CalendarIcon className="calendar-auth-icon" />
            <h2 className="calendar-auth-title">Authentication Required</h2>
            <p className="calendar-auth-desc">
              Please log in to access the Calendar.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const selectedDateEvents = selectedDate ? getEventsForDate(selectedDate) : [];

  // Convert event date strings to Date objects for display
  const eventsWithDates = events.map(event => ({
    ...event,
    dateObj: parseISO(event.date),
  }));

  return (
    <div className="calendar-page">
      {/* Header */}
      <div className="calendar-header">
        <div className="calendar-header-left">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/")}
            aria-label="Back to landing page"
            className="calendar-back-btn"
          >
            <ArrowLeft className="icon-md" />
          </Button>
          <div className="calendar-icon-bubble">
            <CalendarIcon className="calendar-icon" />
          </div>
          <div className="calendar-title-group">
            <h1 className="calendar-title">Calendar</h1>
            <p className="calendar-subtitle">
              Schedule events, manage appointments, and track important dates
            </p>
          </div>
        </div>
        <Button onClick={handleCreateEvent}>
          <Plus className="calendar-new-event-btn-icon" />
          New Event
        </Button>
      </div>

      <div className="calendar-main-grid">
        {/* Calendar View */}
        <Card className="calendar-card-main">
          <CardHeader>
            <div className="calendar-card-header-row">
              <CardTitle>
                {format(currentDate, "MMMM yyyy")}
              </CardTitle>
              <div className="calendar-nav-btns">
                <Button variant="outline" size="icon" onClick={previousMonth}>
                  <ChevronLeft className="icon-sm" />
                </Button>
                <Button variant="outline" size="icon" onClick={nextMonth}>
                  <ChevronRight className="icon-sm" />
                </Button>
                <Button variant="outline" onClick={() => setCurrentDate(new Date())}>
                  Today
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {/* Calendar Grid */}
            <div className="calendar-grid-wrapper">
              {/* Day Headers */}
              <div className="calendar-day-headers">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                  <div key={day} className="calendar-day-header">
                    {day}
                  </div>
                ))}
              </div>

              {/* Calendar Days */}
              <div className="calendar-days-grid">
                {days.map((day, index) => {
                  const dayEvents = getEventsForDate(day);
                  const isCurrentMonth = isSameMonth(day, currentDate);
                  const isToday = isSameDay(day, new Date());
                  const isSelected = selectedDate && isSameDay(day, selectedDate);

                  const btnClasses = [
                    "calendar-day-btn",
                    !isCurrentMonth ? "calendar-day-btn--other-month" : "",
                    isToday ? "calendar-day-btn--today" : "",
                    isSelected ? "calendar-day-btn--selected" : "",
                    !isSelected && isCurrentMonth ? "calendar-day-btn--current-hoverable" : "",
                  ].filter(Boolean).join(" ");

                  return (
                    <button
                      key={index}
                      onClick={() => setSelectedDate(day)}
                      className={btnClasses}
                    >
                      <span className={isSelected ? "calendar-day-number--selected" : "calendar-day-number"}>
                        {format(day, 'd')}
                      </span>
                      {dayEvents.length > 0 && (
                        <div className="calendar-event-dots">
                          {dayEvents.slice(0, 2).map((event) => (
                            <div
                              key={event.id}
                              className="calendar-event-dot"
                              title={event.title}
                            />
                          ))}
                          {dayEvents.length > 2 && (
                            <span className="calendar-event-overflow">+{dayEvents.length - 2}</span>
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Sidebar - Selected Date Events */}
        <div className="calendar-sidebar">
          <Card>
            <CardHeader>
              <CardTitle>Selected Date</CardTitle>
              <CardDescription>
                {selectedDate ? format(selectedDate, "EEEE, MMMM d, yyyy") : "Select a date"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {selectedDate ? (
                selectedDateEvents.length > 0 ? (
                  <div className="calendar-selected-events">
                    {selectedDateEvents.map((event) => (
                      <Card key={event.id} className="calendar-event-card">
                        <div className="calendar-event-card-row">
                          <CalendarDays className="calendar-event-icon" />
                          <div className="calendar-event-body">
                            <h4 className="calendar-event-title">{event.title}</h4>
                            {event.time && (
                              <p className="calendar-event-time">{event.time}</p>
                            )}
                            {event.description && (
                              <p className="calendar-event-desc">{event.description}</p>
                            )}
                          </div>
                          <div className="calendar-event-actions">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEditEvent(event)}
                              className="calendar-event-edit-btn"
                            >
                              <Edit className="calendar-event-edit-icon" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteEvent(event.id)}
                              className="calendar-event-delete-btn"
                            >
                              <Trash2 className="calendar-event-delete-icon" />
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="calendar-no-events">
                    No events scheduled
                  </div>
                )
              ) : (
                <div className="calendar-no-events">
                  Select a date to view events
                </div>
              )}
            </CardContent>
          </Card>

          {/* Upcoming Events */}
          <Card>
            <CardHeader>
              <CardTitle>Upcoming Events</CardTitle>
              <CardDescription>Next 5 events</CardDescription>
            </CardHeader>
            <CardContent>
              {eventsWithDates
                .filter(event => event.dateObj >= new Date())
                .sort((a, b) => a.dateObj.getTime() - b.dateObj.getTime())
                .slice(0, 5)
                .length > 0 ? (
                <div className="calendar-upcoming-list">
                  {eventsWithDates
                    .filter(event => event.dateObj >= new Date())
                    .sort((a, b) => a.dateObj.getTime() - b.dateObj.getTime())
                    .slice(0, 5)
                    .map((event) => (
                      <div key={event.id} className="calendar-upcoming-item">
                        <div className="calendar-upcoming-date-badge">
                          <Badge variant="outline" className="calendar-upcoming-badge-xs">
                            {format(event.dateObj, "MMM d")}
                          </Badge>
                        </div>
                        <div className="calendar-upcoming-event-body">
                          <p className="calendar-upcoming-title">{event.title}</p>
                          {event.time && (
                            <p className="calendar-upcoming-time">{event.time}</p>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              ) : (
                <div className="calendar-no-upcoming">
                  No upcoming events
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Event Dialog */}
      <Dialog open={eventDialogOpen} onOpenChange={(open) => {
        setEventDialogOpen(open);
        if (!open) {
          setEditingEvent(null);
          setEventForm({ title: "", description: "", date: new Date().toISOString().split('T')[0], time: "" });
        }
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingEvent ? "Edit Event" : "New Event"}</DialogTitle>
            <DialogDescription>
              {editingEvent ? "Update event details" : "Create a new calendar event"}
            </DialogDescription>
          </DialogHeader>
          <div className="calendar-dialog-fields">
            <div className="calendar-dialog-field-group">
              <Label htmlFor="event-title">Title *</Label>
              <Input
                id="event-title"
                value={eventForm.title}
                onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                placeholder="Event title"
              />
            </div>
            <div className="calendar-dialog-field-group">
              <Label htmlFor="event-description">Description</Label>
              <Textarea
                id="event-description"
                value={eventForm.description}
                onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                placeholder="Event description"
                rows={3}
              />
            </div>
            <div className="calendar-dialog-field-group">
              <Label htmlFor="event-date">Date *</Label>
              <Input
                id="event-date"
                type="date"
                value={eventForm.date}
                onChange={(e) => setEventForm({ ...eventForm, date: e.target.value })}
              />
            </div>
            <div className="calendar-dialog-field-group">
              <Label htmlFor="event-time">Time</Label>
              <Input
                id="event-time"
                type="time"
                value={eventForm.time}
                onChange={(e) => setEventForm({ ...eventForm, time: e.target.value })}
              />
            </div>
            <Button onClick={handleSaveEvent} className="calendar-dialog-submit-btn" disabled={!eventForm.title.trim()}>
              {editingEvent ? "Update Event" : "Create Event"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
