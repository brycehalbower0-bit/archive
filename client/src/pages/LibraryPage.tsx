import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import "./LibraryPage.css";

export default function LibraryPage() {
  const [, navigate] = useLocation();

  return (
    <div className="library-page">
      <div className="library-page__inner">
        <Button
          variant="ghost"
          size="sm"
          className="library-page__back-btn"
          onClick={() => navigate("/")}
        >
          <ArrowLeft className="icon-xs" />
          Back
        </Button>
      </div>
    </div>
  );
}
