"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

const serviceData = [
  { name: "Diabetes Care", value: 35, color: "var(--brand-primary)" },
  { name: "Hypertension Care", value: 28, color: "var(--brand-secondary)" },
  { name: "Geriatric Care", value: 18, color: "var(--brand-grey)" },
  { name: "Renal Care", value: 12, color: "var(--info)" },
  { name: "Cancer Care", value: 7, color: "var(--success)" },
];

const totalRequests = serviceData.reduce(
  (total, service) => total + service.value,
  0,
);

export default function RequestsByServiceChart() {
  return (
    <section className="rounded-xl border border-border bg-brand-white p-5 shadow-sm">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-foreground">
          Requests by Service
        </h3>

        <p className="mt-1 text-sm text-brand-grey">
          Distribution of appointment requests by healthcare service (sample
          data)
        </p>
      </div>

      <div className="flex flex-col items-center gap-6 sm:flex-row">
        <div className="relative h-64 w-full sm:w-1/2">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={serviceData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius="65%"
                outerRadius="90%"
                paddingAngle={3}
                stroke="none"
              >
                {serviceData.map((service) => (
                  <Cell key={service.name} fill={service.color} />
                ))}
              </Pie>

              <Tooltip />
            </PieChart>
          </ResponsiveContainer>

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-semibold text-foreground">
              {totalRequests}
            </span>

            <span className="mt-1 text-xs text-brand-grey">Total Requests</span>
          </div>
        </div>

        <div className="w-full space-y-4 sm:w-1/2">
          {serviceData.map((service) => (
            <div
              key={service.name}
              className="flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2">
                <span
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: service.color }}
                />

                <span className="text-sm text-foreground">{service.name}</span>
              </div>

              <span className="text-sm font-semibold text-foreground">
                {service.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
