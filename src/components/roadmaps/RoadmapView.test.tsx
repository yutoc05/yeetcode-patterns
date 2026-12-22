import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, cleanup, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Question } from "@/types/question";

const { mockTrackEvent } = vi.hoisted(() => ({
  mockTrackEvent: vi.fn(),
}));

vi.mock("@/lib/analytics", () => ({
  trackEvent: mockTrackEvent,
}));

const { mockSearchParams } = vi.hoisted(() => ({
  mockSearchParams: { current: new URLSearchParams() },
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => mockSearchParams.current,
}));

vi.mock("@/components/layout/AuthContext", () => ({
  useAuth: () => ({ user: null, loading: false, signIn: vi.fn(), signOut: vi.fn(), syncNow: vi.fn(), syncVersion: 0 }),
}));

import ViewSwitcher from "@/components/layout/ViewSwitcher";
import RoadmapView from "@/components/roadmaps/RoadmapView";
import { beginnerRoadmap, experiencedRoadmap } from "@/data/roadmaps";

const testData: Question[] = [
  {
    id: 0,
    title: "Two Sum",
    slug: "two-sum",
    pattern: ["Array", "Hash Table"],
    difficulty: "Easy",
    premium: false,
    companies: [],
  },
  {
    id: 1,
    title: "Contains Duplicate",
    slug: "contains-duplicate",
    pattern: ["Array", "Hash Table", "Sorting"],
    difficulty: "Easy",
    premium: false,
    companies: [],
  },
  {
    id: 2,
    title: "3Sum",
    slug: "3sum",
    pattern: ["Array", "Two Pointers", "Sorting"],
    difficulty: "Medium",
    premium: false,
    companies: [],
  },
];

describe("ViewSwitcher", () => {
  beforeEach(() => {
    mockTrackEvent.mockClear();
    mockSearchParams.current = new URLSearchParams();
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders all three view tabs", () => {
    render(<ViewSwitcher questions={testData} updatedDate="2025-01-01" />);
    expect(screen.getByText("All Questions")).toBeInTheDocument();
    expect(screen.getByText("Beginner Roadmap")).toBeInTheDocument();
    expect(screen.getByText("Experienced Roadmap")).toBeInTheDocument();
  });

  it("defaults to All Questions view", () => {
    render(<ViewSwitcher questions={testData} updatedDate="2025-01-01" />);
    // QuestionsTable renders search, which is unique to the table view
    expect(screen.getByPlaceholderText("Search")).toBeInTheDocument();
  });

  it("switches to beginner roadmap view", async () => {
    const user = userEvent.setup();
    render(<ViewSwitcher questions={testData} updatedDate="2025-01-01" />);
    await user.click(screen.getByText("Beginner Roadmap"));
    expect(await screen.findByText(/structured path for those new/)).toBeInTheDocument();
    expect(mockTrackEvent).toHaveBeenCalledWith("switch_view", { view: "beginner" });
  });

  it("switches to experienced roadmap view", async () => {
    const user = userEvent.setup();
    render(<ViewSwitcher questions={testData} updatedDate="2025-01-01" />);
    await user.click(screen.getByText("Experienced Roadmap"));
    expect(await screen.findByText(/highest-value questions/)).toBeInTheDocument();
    expect(mockTrackEvent).toHaveBeenCalledWith("switch_view", { view: "experienced" });
  });

  it("persists view selection to localStorage", async () => {
    const user = userEvent.setup();
    render(<ViewSwitcher questions={testData} updatedDate="2025-01-01" />);
    await user.click(screen.getByText("Beginner Roadmap"));
    expect(localStorage.getItem("leetcode-patterns-view")).toBe("beginner");
  });

  it("persists experienced view to localStorage", async () => {
    const user = userEvent.setup();
    render(<ViewSwitcher questions={testData} updatedDate="2025-01-01" />);
    await user.click(screen.getByText("Experienced Roadmap"));
    expect(localStorage.getItem("leetcode-patterns-view")).toBe("experienced");
  });

  it("restores view selection from localStorage", () => {
    localStorage.setItem("leetcode-patterns-view", "experienced");
    render(<ViewSwitcher questions={testData} updatedDate="2025-01-01" />);
    expect(screen.getByText(/highest-value questions/)).toBeInTheDocument();
  });

  it("deep links to beginner roadmap via ?view=beginner", () => {
    mockSearchParams.current = new URLSearchParams("view=beginner");
    render(<ViewSwitcher questions={testData} updatedDate="2025-01-01" />);
    expect(screen.getByText(/structured path for those new/)).toBeInTheDocument();
  });

  it("deep links to Experienced Roadmap via ?view=experienced", () => {
    mockSearchParams.current = new URLSearchParams("view=experienced");
    render(<ViewSwitcher questions={testData} updatedDate="2025-01-01" />);
    expect(screen.getByText(/highest-value questions/)).toBeInTheDocument();
  });

  it("URL param takes priority over localStorage", () => {
    localStorage.setItem("leetcode-patterns-view", "experienced");
    mockSearchParams.current = new URLSearchParams("view=beginner");
    render(<ViewSwitcher questions={testData} updatedDate="2025-01-01" />);
    expect(screen.getByText(/structured path for those new/)).toBeInTheDocument();
  });
});

describe("RoadmapView", () => {
  beforeEach(() => {
    mockTrackEvent.mockClear();
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders roadmap header and progress", () => {
    render(<RoadmapView roadmap={beginnerRoadmap} questions={testData} />);
    expect(screen.getByText(beginnerRoadmap.name)).toBeInTheDocument();
    expect(screen.getByText(/structured path for those new/)).toBeInTheDocument();
    // Should show progress with matching questions
    const completedElements = screen.getAllByText(/completed/);
    expect(completedElements.length).toBeGreaterThanOrEqual(1);
  });

  it("renders phase headers", () => {
    render(<RoadmapView roadmap={beginnerRoadmap} questions={testData} />);
    expect(screen.getByText(beginnerRoadmap.phases[0].title)).toBeInTheDocument();
  });

  it("renders questions that exist in the data", () => {
    render(<RoadmapView roadmap={beginnerRoadmap} questions={testData} />);
    // Two Sum and Contains Duplicate are in both testData and the beginner roadmap
    expect(screen.getByText("Two Sum")).toBeInTheDocument();
    expect(screen.getByText("Contains Duplicate")).toBeInTheDocument();
  });

  it("shows pre-populated notes with lightbulb", async () => {
    const user = userEvent.setup();
    render(<RoadmapView roadmap={beginnerRoadmap} questions={testData} />);
    // The beginner roadmap has notes behind a "Show hint" toggle
    const containsDupNote = beginnerRoadmap.phases[0].questions.find(
      (q) => q.slug === "contains-duplicate"
    )!.note;
    // Hint should be hidden initially
    expect(screen.queryByText(containsDupNote)).not.toBeInTheDocument();
    // Click the first "Show hint" button (contains-duplicate appears first)
    const hintButtons = screen.getAllByText("Show hint");
    await user.click(hintButtons[0]);
    expect(screen.getByText(containsDupNote)).toBeInTheDocument();
  });

  it("toggles question completion", async () => {
    const user = userEvent.setup();
    render(<RoadmapView roadmap={beginnerRoadmap} questions={testData} />);
    const checkboxes = screen.getAllByRole("checkbox");
    await user.click(checkboxes[0]);
    expect(mockTrackEvent).toHaveBeenCalledWith("question_toggle", expect.objectContaining({
      completed: true,
    }));
  });

  it("collapses and expands phases", async () => {
    const user = userEvent.setup();
    render(<RoadmapView roadmap={beginnerRoadmap} questions={testData} />);
    const phaseHeader = screen.getByText(beginnerRoadmap.phases[0].title);
    const phaseButton = phaseHeader.closest("button")!;

    // Clicking should collapse
    await user.click(phaseButton);
    // Two Sum should no longer be visible (it's in phase 1)
    expect(screen.queryByText("Two Sum")).not.toBeInTheDocument();

    // Click again to expand
    await user.click(phaseButton);
    expect(screen.getByText("Two Sum")).toBeInTheDocument();
  });

  it("shows difficulty pills for each question", () => {
    render(<RoadmapView roadmap={beginnerRoadmap} questions={testData} />);
    // Both Two Sum and Contains Duplicate are Easy
    const easyPills = screen.getAllByText("Easy");
    expect(easyPills.length).toBeGreaterThanOrEqual(1);
  });

  it("renders experienced roadmap with its phases", () => {
    render(<RoadmapView roadmap={experiencedRoadmap} questions={testData} />);
    expect(screen.getByText(experiencedRoadmap.name)).toBeInTheDocument();
    expect(screen.getByText(experiencedRoadmap.phases[0].title)).toBeInTheDocument();
  });

  it("shows user notes when they exist", () => {
    localStorage.setItem("leetcode-patterns-notes", JSON.stringify({ 0: "My personal note" }));
    render(<RoadmapView roadmap={beginnerRoadmap} questions={testData} />);
    expect(screen.getByText(/My personal note/)).toBeInTheDocument();
  });

  it("toggles hint closed after opening", async () => {
    const user = userEvent.setup();
    render(<RoadmapView roadmap={beginnerRoadmap} questions={testData} />);
    const hintButtons = screen.getAllByText("Show hint");
    await user.click(hintButtons[0]);
    const containsDupNote = beginnerRoadmap.phases[0].questions.find(
      (q) => q.slug === "contains-duplicate"
    )!.note;
    expect(screen.getByText(containsDupNote)).toBeInTheDocument();
    // Click the hint area again to collapse
    await user.click(screen.getByText(containsDupNote));
    expect(screen.queryByText(containsDupNote)).not.toBeInTheDocument();
  });

  it("un-completing a question fires event with completed: false", async () => {
    const user = userEvent.setup();
    // Pre-mark question 1 (Contains Duplicate) as completed - it appears first in the Easy group
    localStorage.setItem("leetcode-patterns-completed", JSON.stringify([1]));
    render(<RoadmapView roadmap={beginnerRoadmap} questions={testData} />);
    // Wait for the useEffect to load completed state
    const checkbox = await screen.findByRole("checkbox", { checked: true });
    await user.click(checkbox);
    expect(mockTrackEvent).toHaveBeenCalledWith("question_toggle", expect.objectContaining({
      completed: false,
    }));
  });

  it("persists completion to localStorage", async () => {
    const user = userEvent.setup();
    render(<RoadmapView roadmap={beginnerRoadmap} questions={testData} />);
    const checkboxes = screen.getAllByRole("checkbox");
    await user.click(checkboxes[0]);
    const stored = JSON.parse(localStorage.getItem("leetcode-patterns-completed")!);
    expect(stored).toContainEqual(expect.any(Number));
  });

  it("toggles star and tracks event", async () => {
    const user = userEvent.setup();
    render(<RoadmapView roadmap={beginnerRoadmap} questions={testData} />);
    const starButtons = screen.getAllByTitle("Star");
    await user.click(starButtons[0]);
    expect(mockTrackEvent).toHaveBeenCalledWith("star_toggle", expect.objectContaining({
      starred: true,
    }));
    // Persists to localStorage
    const stored = JSON.parse(localStorage.getItem("leetcode-patterns-starred")!);
    expect(stored.length).toBeGreaterThan(0);
  });

  it("unstars a starred question", async () => {
    const user = userEvent.setup();
    localStorage.setItem("leetcode-patterns-starred", JSON.stringify([0]));
    render(<RoadmapView roadmap={beginnerRoadmap} questions={testData} />);
    const unstarBtn = screen.getAllByTitle("Unstar");
    await user.click(unstarBtn[0]);
    expect(mockTrackEvent).toHaveBeenCalledWith("star_toggle", expect.objectContaining({
      starred: false,
    }));
  });

  it("opens the inline note editor and saves a note", async () => {
    const user = userEvent.setup();
    render(<RoadmapView roadmap={beginnerRoadmap} questions={testData} />);
    const noteButtons = screen.getAllByTitle("Add note");
    await user.click(noteButtons[0]);
    // Editor opens in the row, not as a dialog
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(noteButtons[0]).toHaveAttribute("aria-expanded", "true");
    const textarea = screen.getByPlaceholderText("Write your notes here...");
    await user.type(textarea, "My study note");
    await user.click(screen.getByText("Done"));
    expect(mockTrackEvent).toHaveBeenCalledWith("note_save", expect.objectContaining({
      has_content: true,
    }));
    expect(screen.queryByPlaceholderText("Write your notes here...")).not.toBeInTheDocument();
    expect(screen.getByText("My study note")).toBeInTheDocument();
  });

  it("keeps several note editors open at once", async () => {
    const user = userEvent.setup();
    render(<RoadmapView roadmap={beginnerRoadmap} questions={testData} />);
    const noteButtons = screen.getAllByTitle("Add note");
    await user.click(noteButtons[0]);
    await user.click(noteButtons[1]);
    expect(screen.getAllByPlaceholderText("Write your notes here...")).toHaveLength(2);
  });

  it("note editor shows unsaved changes warning on cancel", async () => {
    const user = userEvent.setup();
    render(<RoadmapView roadmap={beginnerRoadmap} questions={testData} />);
    const noteButtons = screen.getAllByTitle("Add note");
    await user.click(noteButtons[0]);
    const textarea = screen.getByPlaceholderText("Write your notes here...");
    await user.type(textarea, "unsaved text");
    await user.click(screen.getByText("Cancel"));
    expect(screen.getByText("Unsaved changes")).toBeInTheDocument();
  });

  it("note editor discard button closes without saving", async () => {
    const user = userEvent.setup();
    render(<RoadmapView roadmap={beginnerRoadmap} questions={testData} />);
    const noteButtons = screen.getAllByTitle("Add note");
    await user.click(noteButtons[0]);
    const textarea = screen.getByPlaceholderText("Write your notes here...");
    await user.type(textarea, "will discard");
    await user.click(screen.getByText("Cancel"));
    // Should show the confirm prompt
    await user.click(screen.getByText("Discard"));
    // Editor should be closed
    expect(screen.queryByPlaceholderText("Write your notes here...")).not.toBeInTheDocument();
    expect(mockTrackEvent).not.toHaveBeenCalledWith("note_save", expect.anything());
  });

  it("note editor keep editing returns to editor", async () => {
    const user = userEvent.setup();
    render(<RoadmapView roadmap={beginnerRoadmap} questions={testData} />);
    const noteButtons = screen.getAllByTitle("Add note");
    await user.click(noteButtons[0]);
    const textarea = screen.getByPlaceholderText("Write your notes here...");
    await user.type(textarea, "keep this");
    await user.click(screen.getByText("Cancel"));
    await user.click(screen.getByText("Keep editing"));
    // Should be back in the editor with text preserved
    expect(screen.getByPlaceholderText("Write your notes here...")).toHaveValue("keep this");
  });

  it("renders difficulty group headers for beginner roadmap", () => {
    render(<RoadmapView roadmap={beginnerRoadmap} questions={testData} />);
    // testData has Easy and Medium questions, both matched in beginner roadmap
    expect(screen.getByText("Easy")).toBeInTheDocument();
  });

  it("renders difficulty group headers for experienced roadmap", () => {
    render(<RoadmapView roadmap={experiencedRoadmap} questions={testData} />);
    expect(screen.getByText("Easy")).toBeInTheDocument();
  });

  it("beginner roadmap shows group descriptions", () => {
    render(<RoadmapView roadmap={beginnerRoadmap} questions={testData} />);
    expect(screen.getByText(/Build your foundation/)).toBeInTheDocument();
  });

  it("experienced roadmap hides group descriptions", () => {
    render(<RoadmapView roadmap={experiencedRoadmap} questions={testData} />);
    expect(screen.queryByText(/Build your foundation/)).not.toBeInTheDocument();
  });
});

describe("RoadmapView review dates", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date("2026-03-09T12:00:00Z"));
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  function row(title: string) {
    return screen.getByText(title).closest("div.border-t") as HTMLElement;
  }

  it.each([
    ["beginner", beginnerRoadmap],
    ["experienced", experiencedRoadmap],
  ])("shows the next review date on the %s roadmap", (_, roadmap) => {
    localStorage.setItem("leetcode-patterns-completed", JSON.stringify([0]));
    localStorage.setItem("leetcode-patterns-reminders", JSON.stringify({ "0": { nextReview: "2026-03-16", interval: 7 } }));
    render(<RoadmapView roadmap={roadmap} questions={testData} />);
    const pill = within(row("Two Sum")).getByText("Review in 7d");
    expect(pill).toHaveAttribute("title", "Next review: Mar 16, 2026");
  });

  it("marks a due review and an overdue one", () => {
    localStorage.setItem("leetcode-patterns-completed", JSON.stringify([0, 1]));
    localStorage.setItem("leetcode-patterns-reminders", JSON.stringify({
      "0": { nextReview: "2026-03-09", interval: 3 },
      "1": { nextReview: "2026-03-06", interval: 3 },
    }));
    render(<RoadmapView roadmap={beginnerRoadmap} questions={testData} />);
    expect(within(row("Two Sum")).getByText("Due today")).toBeInTheDocument();
    expect(within(row("Contains Duplicate")).getByText("Overdue 3d")).toBeInTheDocument();
  });

  it("gives the pill the same look however far off the review is", () => {
    localStorage.setItem("leetcode-patterns-completed", JSON.stringify([0, 1, 2]));
    localStorage.setItem("leetcode-patterns-reminders", JSON.stringify({
      "0": { nextReview: "2026-03-11", interval: 3 },
      "1": { nextReview: "2026-04-08", interval: 30 },
      "2": { nextReview: "never", interval: 7 },
    }));
    render(<RoadmapView roadmap={beginnerRoadmap} questions={testData} />);
    const soon = screen.getByText("Review in 2d").className;
    expect(screen.getByText("Review in 30d").className).toBe(soon);
    expect(screen.getByText("No more reviews").className).toBe(soon);
  });

  it("says when a question won't be reviewed again", () => {
    localStorage.setItem("leetcode-patterns-completed", JSON.stringify([0]));
    localStorage.setItem("leetcode-patterns-reminders", JSON.stringify({ "0": { nextReview: "never", interval: 7 } }));
    render(<RoadmapView roadmap={beginnerRoadmap} questions={testData} />);
    expect(within(row("Two Sum")).getByText("No more reviews")).toBeInTheDocument();
  });

  it("shows nothing for a question with no review date", () => {
    localStorage.setItem("leetcode-patterns-reminders", JSON.stringify({ "0": { nextReview: "2026-03-16", interval: 7 } }));
    render(<RoadmapView roadmap={beginnerRoadmap} questions={testData} />);
    expect(within(row("Contains Duplicate")).queryByText(/Review in|Due today|Overdue|No more reviews/)).not.toBeInTheDocument();
  });

  it("schedules a review when a question is ticked and drops it when unticked", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<RoadmapView roadmap={beginnerRoadmap} questions={testData} />);
    await user.click(screen.getByRole("checkbox", { name: "Mark Two Sum as complete" }));
    expect(within(row("Two Sum")).getByText("Review tomorrow")).toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Mark Two Sum as incomplete" }));
    expect(screen.queryByText("Review tomorrow")).not.toBeInTheDocument();
  });
});

describe("RoadmapView next steps", () => {
  beforeEach(() => {
    mockTrackEvent.mockClear();
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders next steps section for beginner roadmap", () => {
    render(<RoadmapView roadmap={beginnerRoadmap} questions={testData} />);
    expect(screen.getByText("Next Steps")).toBeInTheDocument();
    expect(screen.getByText("What to do after completing this roadmap")).toBeInTheDocument();
  });

  it("renders next steps section for experienced roadmap", () => {
    render(<RoadmapView roadmap={experiencedRoadmap} questions={testData} />);
    expect(screen.getByText("Next Steps")).toBeInTheDocument();
  });

  it("renders the correct number of steps", () => {
    render(<RoadmapView roadmap={beginnerRoadmap} questions={testData} />);
    const nextStepsContainer = screen.getByText("Next Steps").closest(".border-blue-300")!;
    const stepNumbers = nextStepsContainer.querySelectorAll(".bg-blue-100");
    // pill + numbered circles
    expect(stepNumbers.length).toBe(beginnerRoadmap.nextSteps!.length + 1);
  });

  it("renders external links with target=_blank", () => {
    render(<RoadmapView roadmap={experiencedRoadmap} questions={testData} />);
    const prampLinks = screen.getAllByText("Pramp");
    const nextStepsPramp = prampLinks.find((el) => el.closest(".border-blue-300"));
    expect(nextStepsPramp?.closest("a")).toHaveAttribute("target", "_blank");
  });

  it("does not render next steps when none are defined", () => {
    const roadmapWithoutSteps = { ...beginnerRoadmap, nextSteps: undefined };
    render(<RoadmapView roadmap={roadmapWithoutSteps} questions={testData} />);
    expect(screen.queryByText("Next Steps")).not.toBeInTheDocument();
  });
});

describe("Roadmap data integrity", () => {
  it("beginner roadmap has no duplicate question slugs", () => {
    const slugs = beginnerRoadmap.phases.flatMap((p) => p.questions.map((q) => q.slug));
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("experienced roadmap has no duplicate question slugs", () => {
    const slugs = experiencedRoadmap.phases.flatMap((p) => p.questions.map((q) => q.slug));
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("experienced roadmap contains exactly 75 questions", () => {
    const count = experiencedRoadmap.phases.reduce(
      (sum, p) => sum + p.questions.length,
      0
    );
    expect(count).toBe(75);
  });

  it("both roadmaps have nextSteps defined", () => {
    expect(beginnerRoadmap.nextSteps).toBeDefined();
    expect(beginnerRoadmap.nextSteps!.length).toBeGreaterThan(0);
    expect(experiencedRoadmap.nextSteps).toBeDefined();
    expect(experiencedRoadmap.nextSteps!.length).toBeGreaterThan(0);
  });

  it("every roadmap question has a non-empty note", () => {
    const allQuestions = [
      ...beginnerRoadmap.phases.flatMap((p) => p.questions),
      ...experiencedRoadmap.phases.flatMap((p) => p.questions),
    ];
    for (const q of allQuestions) {
      expect(q.note.length, `${q.slug} has empty note`).toBeGreaterThan(0);
    }
  });
});

describe("ViewSwitcher edge cases", () => {
  beforeEach(() => {
    mockTrackEvent.mockClear();
    mockSearchParams.current = new URLSearchParams();
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("ignores invalid ?view param and defaults to table", () => {
    mockSearchParams.current = new URLSearchParams("view=nonexistent");
    render(<ViewSwitcher questions={testData} updatedDate="2025-01-01" />);
    expect(screen.getByPlaceholderText("Search")).toBeInTheDocument();
  });

  it("switching back to table removes view param", async () => {
    const user = userEvent.setup();
    render(<ViewSwitcher questions={testData} updatedDate="2025-01-01" />);
    await user.click(screen.getByText("Beginner Roadmap"));
    await user.click(screen.getByText("All Questions"));
    expect(localStorage.getItem("leetcode-patterns-view")).toBe("table");
  });
});
