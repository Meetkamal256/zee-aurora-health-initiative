import Image from "next/image";

const features = [
  "Manage appointments",
  "Respond to enquiries",
  "Update healthcare services",
  "Manage authorised users",
];

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-screen bg-white">
      {/* Left branding panel */}
      <section className="relative hidden w-[44%] flex-col justify-between overflow-hidden bg-[#142F55] p-10 text-white lg:flex xl:p-14">
        {/* Decorative background elements */}
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full border border-white/10" />
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full border border-white/10" />
        <div className="absolute -bottom-32 -left-24 h-80 w-80 rounded-full bg-[#F4801C]" />
        
        <div className="relative z-10">
          <Image
            src="/brand/logo-white-horizontal-1.png"
            alt="Zee Aurora Health Initiative"
            width={320}
            height={86}
            priority
            className="h-auto w-64 object-contain object-left"
          />
          
          <div className="mt-12 inline-flex rounded-full border border-white/40 bg-white/10 px-4 py-2 text-sm font-medium">
            Admin Portal
          </div>
          
          <h1 className="mt-8 text-3xl font-bold tracking-tight xl:text-4xl">
            Welcome Back
          </h1>
          
          <p className="mt-4 max-w-sm text-base leading-7 text-white/85">
            Sign in to the ZAHI admin portal to manage appointments, enquiries,
            healthcare services and more.
          </p>
        </div>
        
        <div className="relative z-10 space-y-6">
          {features.map((feature) => (
            <div key={feature} className="flex items-center gap-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-lg">
                ✓
              </span>
              <span className="text-sm font-medium sm:text-base">
                {feature}
              </span>
            </div>
          ))}
          
          <p className="pt-8 text-xs text-white/60">
            Zee Aurora Health Initiative · The Healing Dawn
          </p>
        </div>
      </section>
      
      {/* Right login panel */}
      <section className="relative flex min-h-screen flex-1 items-center justify-center overflow-hidden px-6 py-12 sm:px-10 lg:px-12">
        {/* Decorative corner accent */}
        <div className="absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[#0F74BC]/10" />
        
        <div className="relative z-10 w-full max-w-md">
          {/* Mobile logo */}
          <div className="mb-12 lg:hidden">
            <Image
              src="/brand/logo-colored-horizontal-1.svg"
              alt="Zee Aurora Health Initiative"
              width={280}
              height={75}
              priority
              className="h-auto w-56 object-contain object-left"
            />
          </div>
          
          <div className="mb-9">
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.15em] text-[#0F74BC]">
              Admin Portal
            </p>
            
            <h2 className="text-3xl font-bold tracking-tight text-[#14243A] sm:text-4xl">
              Admin Login
            </h2>
            
            <p className="mt-3 text-sm leading-6 text-gray-600 sm:text-base">
              Access the ZAHI admin dashboard.
            </p>
          </div>
          
          <form className="space-y-6">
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
                required
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-[#14243A] outline-none transition placeholder:text-gray-400 focus:border-[#0F74BC] focus:ring-2 focus:ring-[#0F74BC]/15"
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
              
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                required
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-[#14243A] outline-none transition placeholder:text-gray-400 focus:border-[#0F74BC] focus:ring-2 focus:ring-[#0F74BC]/15"
              />
            </div>
            
            {/* Remember me and forgot password */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
              <label className="flex cursor-pointer items-center gap-2 text-gray-700">
                <input
                  type="checkbox"
                  name="rememberMe"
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
            
            {/* Sign in button */}
            <button
              type="button"
              className="flex w-full items-center justify-center rounded-lg bg-[#0F74BC] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0C609D] focus:outline-none focus:ring-2 focus:ring-[#0F74BC] focus:ring-offset-2"
            >
              Sign In
            </button>
          </form>
          
          <div className="mt-8 border-t border-gray-200 pt-6 text-center">
            <p className="text-xs leading-5 text-gray-500">
              This portal is restricted to authorised ZAHI personnel.
              Unauthorised access is prohibited.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
