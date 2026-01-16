/**
 * Glass interaction manager for micro-interactions
 */
import type { UIStyle } from "../types";

interface InteractionHandlers {
  scroll?: () => void;
  buttons: Array<{ element: HTMLElement; handler: (e: MouseEvent) => void }>;
  cards: Array<{ element: HTMLElement; enterHandler: () => void; leaveHandler: () => void }>;
}

export class GlassInteractions {
  private static mouseX: number = 0;
  private static mouseY: number = 0;
  private static handlers: Map<HTMLElement, InteractionHandlers> = new Map();

  /**
   * Initialize button interactions based on style
   */
  static initializeButtons(root: HTMLElement, style: UIStyle): void {
    if (!style.includes("liquidglass") && !style.includes("-")) {
      return; // Only for glass styles
    }

    // Clean up existing button handlers
    this.cleanupButtons(root);

    const handlers: InteractionHandlers = this.handlers.get(root) || { buttons: [], cards: [] };
    handlers.buttons = [];

    const buttons = root.querySelectorAll("button, [role='button']");
    buttons.forEach((button) => {
      const element = button as HTMLElement;
      
      // Ripple effect on click
      const handler = (e: MouseEvent) => {
        this.createRipple(element, e, style);
      };
      
      element.addEventListener("click", handler);
      handlers.buttons.push({ element, handler });
    });

    this.handlers.set(root, handlers);
  }

  /**
   * Initialize card interactions based on style
   */
  static initializeCards(root: HTMLElement, style: UIStyle): void {
    if (!style.includes("liquidglass") && !style.includes("-")) {
      return;
    }

    // Clean up existing card handlers
    this.cleanupCards(root);

    const handlers: InteractionHandlers = this.handlers.get(root) || { buttons: [], cards: [] };
    handlers.cards = [];

    const cards = root.querySelectorAll("[class*='card'], .liquidglass-primary, .liquidglass-secondary");
    cards.forEach((card) => {
      const element = card as HTMLElement;
      
      // Breathing effect on hover
      const enterHandler = () => {
        element.style.transition = "transform 0.3s ease, box-shadow 0.3s ease";
        element.style.transform = "scale(1.01)";
      };
      
      const leaveHandler = () => {
        element.style.transform = "scale(1)";
      };
      
      element.addEventListener("mouseenter", enterHandler);
      element.addEventListener("mouseleave", leaveHandler);
      handlers.cards.push({ element, enterHandler, leaveHandler });
    });

    this.handlers.set(root, handlers);
  }

  /**
   * Handle scroll interactions for light stretching
   */
  static handleScroll(root: HTMLElement, style: UIStyle): void {
    if (!style.includes("liquidglass") && !style.includes("-")) {
      return;
    }

    // Clean up existing scroll handler
    const existingHandlers = this.handlers.get(root);
    if (existingHandlers?.scroll) {
      root.removeEventListener("scroll", existingHandlers.scroll);
    }

    const scrollHandler = () => {
      // Light stretch effect can be added here
      // This is a placeholder for scroll-based interactions
    };

    root.addEventListener("scroll", scrollHandler, { passive: true });
    
    const handlers: InteractionHandlers = existingHandlers || { buttons: [], cards: [] };
    handlers.scroll = scrollHandler;
    this.handlers.set(root, handlers);
  }

  /**
   * Create ripple effect on button click
   */
  private static createRipple(element: HTMLElement, event: MouseEvent, style: UIStyle): void {
    const ripple = document.createElement("div");
    ripple.className = "glass-ripple-effect";
    
    const rect = element.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const size = Math.max(rect.width, rect.height);
    
    ripple.style.position = "absolute";
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;
    ripple.style.width = `${size}px`;
    ripple.style.height = `${size}px`;
    ripple.style.borderRadius = "50%";
    ripple.style.background = style.includes("amber-drift")
      ? "rgba(255, 200, 100, 0.3)" // Warm ripple
      : style.includes("frosted-silence")
      ? "rgba(200, 220, 255, 0.3)" // Cool ripple
      : "rgba(255, 255, 255, 0.3)"; // Default ripple
    ripple.style.transform = "translate(-50%, -50%) scale(0)";
    ripple.style.animation = "glass-ripple 0.6s ease-out";
    ripple.style.pointerEvents = "none";
    ripple.style.zIndex = "1000";
    
    element.style.position = "relative";
    element.style.overflow = "hidden";
    element.appendChild(ripple);
    
    setTimeout(() => {
      ripple.remove();
    }, 600);
  }

  /**
   * Cleanup all button listeners for a root element
   */
  private static cleanupButtons(root: HTMLElement): void {
    const handlers = this.handlers.get(root);
    if (handlers?.buttons) {
      handlers.buttons.forEach(({ element, handler }) => {
        element.removeEventListener("click", handler);
      });
      handlers.buttons = [];
    }
  }

  /**
   * Cleanup all card listeners for a root element
   */
  private static cleanupCards(root: HTMLElement): void {
    const handlers = this.handlers.get(root);
    if (handlers?.cards) {
      handlers.cards.forEach(({ element, enterHandler, leaveHandler }) => {
        element.removeEventListener("mouseenter", enterHandler);
        element.removeEventListener("mouseleave", leaveHandler);
      });
      handlers.cards = [];
    }
  }

  /**
   * Cleanup all listeners for a root element
   */
  static cleanup(root: HTMLElement): void {
    const handlers = this.handlers.get(root);
    if (!handlers) {
      return;
    }

    // Cleanup scroll handler
    if (handlers.scroll) {
      root.removeEventListener("scroll", handlers.scroll);
      handlers.scroll = undefined;
    }

    // Cleanup button handlers
    this.cleanupButtons(root);

    // Cleanup card handlers
    this.cleanupCards(root);

    // Remove handlers entry
    this.handlers.delete(root);
  }
}
