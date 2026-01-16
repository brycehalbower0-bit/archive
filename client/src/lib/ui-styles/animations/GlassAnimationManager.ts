/**
 * Animation manager for glass effects
 */
export interface KeyframeDefinition {
  frames: Record<string | number, Record<string, string>>;
  properties: string[];
}

export class GlassAnimationManager {
  private static keyframes: Map<string, KeyframeDefinition> = new Map();

  /**
   * Register an animation keyframe definition
   */
  static registerAnimation(name: string, definition: KeyframeDefinition): void {
    this.keyframes.set(name, definition);
  }

  /**
   * Get CSS keyframe animation string
   */
  static getAnimationCSS(name: string): string {
    const definition = this.keyframes.get(name);
    if (!definition) {
      return "";
    }

    const frames = Object.entries(definition.frames)
      .map(([key, styles]) => {
        const percentage = typeof key === "number" ? `${key}%` : key;
        const styleString = Object.entries(styles)
          .map(([prop, value]) => `    ${prop}: ${value};`)
          .join("\n");
        return `  ${percentage} {\n${styleString}\n  }`;
      })
      .join("\n");

    return `@keyframes ${name} {\n${frames}\n}`;
  }

  /**
   * Inject all registered animations into a style element
   */
  static injectAnimations(container: HTMLElement): void {
    const styleId = "glass-animations";
    let styleElement = document.getElementById(styleId) as HTMLStyleElement;

    if (!styleElement) {
      styleElement = document.createElement("style");
      styleElement.id = styleId;
      document.head.appendChild(styleElement);
    }

    const css = Array.from(this.keyframes.keys())
      .map(name => this.getAnimationCSS(name))
      .join("\n\n");

    styleElement.textContent = css;
  }
}
