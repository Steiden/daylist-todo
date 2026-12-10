import { expect, test, type Page } from "@playwright/test";

async function addTask(page: Page, title: string) {
	await page.getByRole("textbox", { name: "Новая задача" }).fill(title);
	await page.getByRole("button", { name: "Добавить задачу" }).click();
	await expect(page.getByText(title, { exact: true })).toBeVisible();
}

test.beforeEach(async ({ page }) => {
	await page.goto("/");
	// Start with an isolated list so tests do not depend on execution order.
	await page.evaluate(() => window.localStorage.clear());
	await page.reload();
	await expect(page.locator('[data-app-ready="true"]')).toBeVisible();
});

test("adds a task and keeps it after a page reload", async ({ page }) => {
	await addTask(page, "Подготовить портфолио");
	// Wait for the persistence effect before reloading the document.
	await expect
		.poll(async () =>
			page.evaluate(() => {
				const stored = window.localStorage.getItem("daylist.tasks.v1");
				return stored ? JSON.parse(stored).length : 0;
			}),
		)
		.toBe(1);

	await page.reload();

	await expect(page.getByText("Подготовить портфолио", { exact: true })).toBeVisible();
	await expect(page.getByTestId("stat-all")).toHaveText("1");
});

test("marks a task as completed", async ({ page }) => {
	await addTask(page, "Отправить тестовое задание");

	await page
		.getByRole("checkbox", {
			name: "Отметить задачу «Отправить тестовое задание» выполненной",
		})
		.click();

	await expect(
		page.getByRole("checkbox", {
			name: "Вернуть задачу «Отправить тестовое задание» в активные",
		}),
	).toHaveAttribute("aria-checked", "true");
	await expect(page.getByTestId("stat-done")).toHaveText("1");
	await expect(page.getByTestId("stat-active")).toHaveText("0");
});

test("filters active and completed tasks", async ({ page }) => {
	await addTask(page, "Активная задача");
	await addTask(page, "Завершенная задача");

	await page
		.getByRole("checkbox", {
			name: "Отметить задачу «Завершенная задача» выполненной",
		})
		.click();

	await page.getByRole("tab", { name: "Выполненные" }).click();
	await expect(page.getByText("Завершенная задача", { exact: true })).toBeVisible();
	await expect(page.getByText("Активная задача", { exact: true })).toHaveCount(0);

	await page.getByRole("tab", { name: "Активные" }).click();
	await expect(page.getByText("Активная задача", { exact: true })).toBeVisible();
	await expect(page.getByText("Завершенная задача", { exact: true })).toHaveCount(0);
});

test("deletes a task from the list", async ({ page }) => {
	await addTask(page, "Удалить эту задачу");

	await page.getByRole("button", { name: "Удалить задачу: Удалить эту задачу" }).click();

	await expect(page.getByText("Удалить эту задачу", { exact: true })).toHaveCount(0);
	await expect(page.getByTestId("stat-all")).toHaveText("0");
});

test("does not add an empty task", async ({ page }) => {
	const addButton = page.getByRole("button", { name: "Добавить задачу" });

	await expect(addButton).toBeDisabled();
	await page.getByRole("textbox", { name: "Новая задача" }).fill("   ");
	await expect(addButton).toBeDisabled();
});

test("handles a large list of 500 tasks without losing data", async ({ page }) => {
	// Seed storage directly to simulate a user with a long task history.
	const tasks = Array.from({ length: 500 }, (_, index) => ({
		id: `bulk-task-${index + 1}`,
		title: `Массовая задача ${index + 1}`,
		completed: index % 2 === 0,
		createdAt: 1_700_000_000_000 + index,
	}));

	await page.evaluate((seededTasks) => {
		window.localStorage.setItem("daylist.tasks.v1", JSON.stringify(seededTasks));
	}, tasks);
	await page.reload();
	await expect(page.locator('[data-app-ready="true"]')).toBeVisible();

	// All records and aggregate counters should be rendered consistently.
	await expect(page.getByTestId("stat-all")).toHaveText("500");
	await expect(page.getByTestId("stat-active")).toHaveText("250");
	await expect(page.getByTestId("stat-done")).toHaveText("250");
	await expect(page.getByTestId("task-list").locator("li")).toHaveCount(500);

	// Filters must work over the full dataset, not just the first page of items.
	await page.getByRole("tab", { name: "Активные" }).click();
	await expect(page.getByTestId("task-list").locator("li")).toHaveCount(250);
	await expect(page.getByText("Массовая задача 2", { exact: true })).toBeVisible();
	await expect(page.getByText("Массовая задача 1", { exact: true })).toHaveCount(0);

	await page.getByRole("tab", { name: "Выполненные" }).click();
	await expect(page.getByTestId("task-list").locator("li")).toHaveCount(250);
	await expect(page.getByText("Массовая задача 1", { exact: true })).toBeVisible();
	await expect(page.getByText("Массовая задача 2", { exact: true })).toHaveCount(0);

	// Reload and verify that the complete dataset is still stored.
	await page.reload();
	await expect(page.locator('[data-app-ready="true"]')).toBeVisible();
	await expect(page.getByTestId("stat-all")).toHaveText("500");
	await expect(page.getByTestId("task-list").locator("li")).toHaveCount(500);
	await expect
		.poll(async () =>
			page.evaluate(() => {
				const stored = window.localStorage.getItem("daylist.tasks.v1");
				return stored ? JSON.parse(stored).length : 0;
			}),
		)
		.toBe(500);
});


test("keeps the layout usable without horizontal overflow at 320px", async ({ page }) => {
  const longTaskTitle = "ДлинноеНазваниеЗадачиБезПробелов".repeat(4);

  for (const width of [320, 360, 375]) {
    await page.setViewportSize({ width, height: 800 });

    const documentWidth = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
      body: document.body.scrollWidth,
    }));

    expect(documentWidth.content).toBeLessThanOrEqual(documentWidth.viewport);
    expect(documentWidth.body).toBeLessThanOrEqual(documentWidth.viewport);

    if (width === 320) {
      await addTask(page, longTaskTitle);
      await expect(page.getByText(longTaskTitle, { exact: true })).toBeVisible();

      // Long unbroken titles must wrap instead of expanding the page width.
      const afterAddingTask = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        content: document.documentElement.scrollWidth,
      }));
      expect(afterAddingTask.content).toBeLessThanOrEqual(afterAddingTask.viewport);

      // Compact mobile filter labels remain usable while their accessible names stay descriptive.
      await page.getByRole("tab", { name: "Активные" }).click();
      await expect(page.getByText(longTaskTitle, { exact: true })).toBeVisible();
    }
  }
});
