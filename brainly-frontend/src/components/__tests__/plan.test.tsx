import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axios from "axios";
import { MemoryRouter } from "react-router-dom";
import { PlanSettings } from "../settings/plan";
import { ThemeProvider } from "../../theme/ThemeProvider";
import { BillingProvider } from "../../billing/BillingProvider";
import { API_URL } from "../../config";

vi.mock("axios", async () => {
  const actual = await vi.importActual<typeof import("axios")>("axios");
  return {
    ...actual,
    default: {
      ...actual.default,
      get: vi.fn(),
      post: vi.fn(),
    },
  };
});

vi.mock("@clerk/react", () => ({
  useAuth: () => ({
    getToken: vi.fn().mockResolvedValue("test-token"),
    isSignedIn: true,
    isLoaded: true,
  }),
}));

const FREE = {
  plan: "free" as const,
  interval: null,
  status: null,
  currentPeriodEnd: null,
  cancelAtPeriodEnd: false,
  renewal: null,
  noteCount: 2,
  noteLimit: 50,
  entitlements: {
    extension: false,
    unlimitedNotes: false,
    weeklyAdvice: false,
  },
};

const PREMIUM = {
  ...FREE,
  plan: "premium" as const,
  interval: "monthly" as const,
  status: "active",
  currentPeriodEnd: "2026-06-01T00:00:00.000Z",
  noteLimit: null,
  entitlements: {
    extension: true,
    unlimitedNotes: true,
    weeklyAdvice: true,
  },
};

const renderPlan = () =>
  render(
    <MemoryRouter initialEntries={["/dashboard"]}>
      <BillingProvider>
        <ThemeProvider>
          <PlanSettings />
        </ThemeProvider>
      </BillingProvider>
    </MemoryRouter>,
  );

describe("plan payments", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(axios.get).mockResolvedValue({ data: FREE });
    vi.mocked(axios.post).mockResolvedValue({
      data: { checkoutUrl: "https://checkout.dodopayments.com/session" },
    });
  });

  it("shows the monthly and lifetime launch prices", async () => {
    renderPlan();

    expect(
      await screen.findByRole("heading", {
        name: "Upgrade for less than a coffee",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Launch prices\./)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Current plan" })).toBeDisabled();
    expect(screen.getAllByText("Unlimited saves")).toHaveLength(2);
    expect(screen.getAllByText("Weekly advice email")).toHaveLength(2);
    expect(screen.getByText("No recurring payments")).toBeInTheDocument();
    expect(screen.getByText("$2")).toBeInTheDocument();
    expect(screen.getByText("$5")).toBeInTheDocument();
    expect(screen.getByText("$4")).toBeInTheDocument();
    expect(screen.getByText("$12")).toBeInTheDocument();
    expect(
      await screen.findByText(
        /2 of 50 saves used\. Deleting a save does not give one back\./,
      ),
    ).toBeInTheDocument();

    await waitFor(() =>
      expect(axios.get).toHaveBeenCalledWith(
        `${API_URL}/billing/me`,
        expect.anything(),
      ),
    );
  });

  it("starts checkout for the plan that was chosen", async () => {
    const user = userEvent.setup();
    const assign = vi.fn();
    vi.stubGlobal("location", { ...window.location, assign });

    renderPlan();
    const monthly = await screen.findByRole("button", { name: /Subscribe monthly/ });
    await waitFor(() => expect(monthly).toBeEnabled());

    await user.click(monthly);

    await waitFor(() =>
      expect(axios.post).toHaveBeenCalledWith(
        `${API_URL}/billing/checkout`,
        { plan: "monthly" },
        expect.anything(),
      ),
    );
    expect(assign).toHaveBeenCalledWith("https://checkout.dodopayments.com/session");
  });

  it("offers billing management once premium is active", async () => {
    vi.mocked(axios.get).mockResolvedValue({ data: PREMIUM });
    vi.mocked(axios.post).mockResolvedValue({
      data: { portalUrl: "https://customer.dodopayments.com/portal" },
    });
    const user = userEvent.setup();
    const assign = vi.fn();
    vi.stubGlobal("location", { ...window.location, assign });

    renderPlan();

    expect(await screen.findByText(/Renews automatically on/)).toBeInTheDocument();
    expect(screen.getByText(/Next charge/)).toBeInTheDocument();
    expect(screen.getByText("Active")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Monthly plan" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Current plan" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Get lifetime access" })).toBeEnabled();
    expect(screen.queryByRole("button", { name: /Subscribe monthly/ })).toBeNull();

    await user.click(screen.getByRole("button", { name: /Cancel plan/ }));

    await waitFor(() =>
      expect(axios.post).toHaveBeenCalledWith(
        `${API_URL}/billing/portal`,
        {},
        expect.anything(),
      ),
    );
    expect(assign).toHaveBeenCalledWith("https://customer.dodopayments.com/portal");
  });
});
