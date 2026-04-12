import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import "./not-found.css";

export default function NotFound() {
  return (
    <div className="not-found-page">
      <Card className="not-found-page__card">
        <CardContent className="not-found-page__content">
          <div className="not-found-page__header-row">
            <AlertCircle className="not-found-page__icon" />
            <h1 className="not-found-page__title">404 Page Not Found</h1>
          </div>

          <p className="not-found-page__description">
            Did you forget to add the page to the router?
          </p>

          <div className="not-found-page__footer">
            <Link href="/" className="not-found-page__home-link">
              <Button className="not-found-page__home-btn">
                Return Home
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
