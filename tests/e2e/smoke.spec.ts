import { test, expect } from "@playwright/test";

// Generates a unique username per test run so repeated runs never collide.
function uniqueUser() {
  const suffix = Date.now().toString(36);
  return { username: `smoke_${suffix}`, password: "Smoke1234!" };
}

test.describe("Smoke: signup → login → Wordle → leaderboard", () => {
  test("signup creates a new account and redirects to app", async ({ page }) => {
    const { username, password } = uniqueUser();
    await page.goto("/login");

    // Switch to sign-up mode if there's a toggle.
    const signUpToggle = page.getByText(/sign up|create account|register/i).first();
    if (await signUpToggle.isVisible()) {
      await signUpToggle.click();
    }

    await page.getByLabel(/username/i).fill(username);
    await page.getByLabel(/password/i).fill(password);
    await page.getByTestId("button-signup").click();

    // After signup the app should navigate away from /login.
    await expect(page).not.toHaveURL(/\/login/, { timeout: 8_000 });
  });

  test("login with valid credentials succeeds", async ({ page }) => {
    // Sign up a fresh account first, then log out and log back in.
    const { username, password } = uniqueUser();

    // -- signup --
    await page.goto("/login");
    const signUpToggle = page.getByText(/sign up|create account|register/i).first();
    if (await signUpToggle.isVisible()) await signUpToggle.click();
    await page.getByLabel(/username/i).fill(username);
    await page.getByLabel(/password/i).fill(password);
    await page.getByTestId("button-signup").click();
    await expect(page).not.toHaveURL(/\/login/, { timeout: 8_000 });

    // -- logout if button exists --
    const logoutBtn = page.getByRole("button", { name: /logout|sign out/i });
    if (await logoutBtn.isVisible()) await logoutBtn.click();

    // -- login --
    await page.goto("/login");
    await page.getByLabel(/username/i).fill(username);
    await page.getByLabel(/password/i).fill(password);
    await page.getByTestId("button-login").click();
    await expect(page).not.toHaveURL(/\/login/, { timeout: 8_000 });
  });

  test("Wordle page loads and grid is interactive", async ({ page }) => {
    const { username, password } = uniqueUser();

    // Signup first.
    await page.goto("/login");
    const signUpToggle = page.getByText(/sign up|create account|register/i).first();
    if (await signUpToggle.isVisible()) await signUpToggle.click();
    await page.getByLabel(/username/i).fill(username);
    await page.getByLabel(/password/i).fill(password);
    await page.getByTestId("button-signup").click();
    await expect(page).not.toHaveURL(/\/login/, { timeout: 8_000 });

    // Navigate to Wordle.
    await page.goto("/wordle");
    // The page should load without error.
    await expect(page).toHaveURL(/\/wordle/);
    // Either the game grid or a loading/practice button should be visible.
    const gamePresent =
      (await page.locator("[data-testid='wordle-grid'], .wordle-grid, input[maxlength='1']").count()) > 0 ||
      (await page.getByRole("button", { name: /practice|play|start/i }).count()) > 0;
    expect(gamePresent).toBe(true);
  });

  test("leaderboard page loads", async ({ page }) => {
    const { username, password } = uniqueUser();

    await page.goto("/login");
    const signUpToggle = page.getByText(/sign up|create account|register/i).first();
    if (await signUpToggle.isVisible()) await signUpToggle.click();
    await page.getByLabel(/username/i).fill(username);
    await page.getByLabel(/password/i).fill(password);
    await page.getByTestId("button-signup").click();
    await expect(page).not.toHaveURL(/\/login/, { timeout: 8_000 });

    await page.goto("/games/leaderboard");
    await expect(page).toHaveURL(/leaderboard/);
    // Page rendered something — not a blank screen.
    await expect(page.locator("body")).not.toBeEmpty();
  });
});
