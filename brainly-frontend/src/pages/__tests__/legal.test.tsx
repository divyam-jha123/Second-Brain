import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { PrivacyPolicy } from "../Privacy";
import { TermsOfService } from "../Terms";

describe("legal pages", () => {
  it("publishes the terms with the operator and no postal address", () => {
    render(
      <MemoryRouter>
        <TermsOfService />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("heading", { name: "Terms of Service" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Divyam Jha/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/MongoDB Atlas/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/postal address/i)).not.toBeInTheDocument();
    const policyLinks = screen.getAllByRole("link", { name: "Privacy Policy" });
    expect(policyLinks.length).toBeGreaterThan(0);
    for (const link of policyLinks) {
      expect(link).toHaveAttribute("href", "/privacy");
    }
  });

  it("names MongoDB Atlas as the database provider", () => {
    render(
      <MemoryRouter>
        <PrivacyPolicy />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("heading", { name: "Privacy Policy" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("MongoDB Atlas").length).toBeGreaterThan(0);
    expect(
      screen.getByRole("link", { name: "https://www.mongodb.com/legal/privacy-policy" }),
    ).toHaveAttribute("href", "https://www.mongodb.com/legal/privacy-policy");
    expect(screen.queryByText(/\[/)).not.toBeInTheDocument();
  });
});
