/**
 * Error Boundary Component
 * Catches React rendering errors and displays a fallback UI
 */

import React, { Component, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, RefreshCw } from "lucide-react";
import "./ErrorBoundary.css";

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("[ERROR BOUNDARY] Caught error:", error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="error-boundary">
          <Card className="error-boundary__card">
            <CardHeader className="error-boundary__card-header">
              <div className="error-boundary__icon-row">
                <AlertCircle className="error-boundary__alert-icon" />
              </div>
              <CardTitle className="error-boundary__card-title">Something went wrong</CardTitle>
              <CardDescription>
                An unexpected error occurred. Please try refreshing the page.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="error-boundary__content-stack">
                {process.env.NODE_ENV === "development" && this.state.error && (
                  <div className="error-boundary__error-box">
                    <p className="error-boundary__error-message">
                      {this.state.error.message}
                    </p>
                    {this.state.error.stack && (
                      <details className="error-boundary__stack-details">
                        <summary className="error-boundary__stack-summary">
                          Stack trace
                        </summary>
                        <pre className="error-boundary__stack-trace">
                          {this.state.error.stack}
                        </pre>
                      </details>
                    )}
                  </div>
                )}
                <Button onClick={this.handleReset} className="error-boundary__refresh-btn" variant="default">
                  <RefreshCw className="error-boundary__btn-icon" />
                  Refresh Page
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}
