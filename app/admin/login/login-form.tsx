"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export default function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  
  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    
    setErrorMessage("");
    setIsLoading(true);
    
    try {
      const { error } = await authClient.signIn.email({
        email,
        password,
        rememberMe,
      });
      
      if (error) {
        setErrorMessage(
          error.message || "Unable to sign in. Please try again.",
        );
        return;
      }
      
      window.location.assign("/admin");
    } catch {
      setErrorMessage("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }
  
  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Email */}
      <div>
        <label
          htmlFor="email"
          className="mb-2 block text-sm font-semibold text-[#14243A]"
        >
          Email Address <span className="text-red-500">*</span>
        </label>
        
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="Enter your email address"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          disabled={isLoading}
          className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-[#14243A] outline-none transition placeholder:text-gray-400 focus:border-[#0F74BC] focus:ring-2 focus:ring-[#0F74BC]/15 disabled:opacity-60"
        />
      </div>
      
      {/* Password */}
      <div>
        <label
          htmlFor="password"
          className="mb-2 block text-sm font-semibold text-[#14243A]"
        >
          Password <span className="text-red-500">*</span>
        </label>
        
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            disabled={isLoading}
            className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 pr-16 text-sm text-[#14243A] outline-none transition placeholder:text-gray-400 focus:border-[#0F74BC] focus:ring-2 focus:ring-[#0F74BC]/15 disabled:opacity-60"
          />
          
          <button
            type="button"
            onClick={() => setShowPassword((current) => !current)}
            disabled={isLoading}
            className="absolute inset-y-0 right-3 text-xs font-medium text-[#0F74BC] hover:text-[#F4801C]"
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
      </div>
      
      {/* Remember me and forgot password */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <label className="flex cursor-pointer items-center gap-2 text-gray-700">
          <input
            type="checkbox"
            name="rememberMe"
            checked={rememberMe}
            onChange={(event) => setRememberMe(event.target.checked)}
            disabled={isLoading}
            className="h-4 w-4 rounded border-gray-300 accent-[#0F74BC]"
          />
          Remember me
        </label>
        
        <a
          href="/admin/forgot-password"
          className="font-medium text-[#0F74BC] transition hover:text-[#F4801C]"
        >
          Forgot password?
        </a>
      </div>
      
      {/* Error message */}
      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {errorMessage}
        </div>
      )}
      
      {/* Sign in button */}
      <button
        type="submit"
        disabled={isLoading}
        className="flex w-full items-center justify-center rounded-lg bg-[#0F74BC] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0C609D] focus:outline-none focus:ring-2 focus:ring-[#0F74BC] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isLoading ? "Signing in..." : "Sign In"}
      </button>
    </form>
  );
}
