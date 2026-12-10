import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import App from "./App";
import { supabase } from "./supabase";

jest.mock("./supabase", () => ({
  supabase: {
    auth: {
      getSession: jest.fn(),
      onAuthStateChange: jest.fn(),
      signInWithPassword: jest.fn(),
    },
  },
}));

describe("App authentication", () => {
  beforeEach(() => {
    supabase.auth.getSession.mockResolvedValue({ data: { session: null } });
    supabase.auth.onAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe: jest.fn() } },
    });
  });

  it("shows a clear message when sign-in credentials are rejected", async () => {
    supabase.auth.signInWithPassword.mockRejectedValue(
      new Error("Invalid login credentials"),
    );
    render(<App />);

    await screen.findByRole("heading", { name: "Sign in to Taskflow" });
    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "user@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "incorrect-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Email or password is incorrect.",
    );
  });

  it("opens the account registration form", async () => {
    render(<App />);
    await screen.findByRole("heading", { name: "Sign in to Taskflow" });

    fireEvent.click(screen.getByRole("button", { name: "Create an account" }));

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Start working with Taskflow" }),
      ).toBeInTheDocument();
    });
    expect(screen.getByLabelText("Name")).toBeRequired();
    expect(screen.getByLabelText("Password")).toHaveAttribute("minLength", "8");
  });
});
