"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const appointmentData = [
  { month: "Jan", requests: 32, confirmed: 24 },
  { month: "Feb", requests: 45, confirmed: 35 },
  { month: "Mar", requests: 38, confirmed: 29 },
  { month: "Apr", requests: 56, confirmed: 43 },
  { month: "May", requests: 48, confirmed: 38 },
  { month: "Jun", requests: 67, confirmed: 52 },
];

export default function AppointmentActivityChart() {
  return (
    <section className="rounded-xl border border-border bg-brand-white p-5 shadow-sm">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-foreground">
          Appointment Activity
        </h3>

        <p className="mt-1 text-sm text-brand-grey">
          Monthly appointment request trends (sample data)
        </p>
      </div>

      <div className="h-80 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={appointmentData}
            margin={{ top: 5, right: 10, left: -15, bottom: 5 }}
          >
            <CartesianGrid
              stroke="var(--border)"
              strokeDasharray="3 3"
              vertical={false}
            />

            <XAxis
              dataKey="month"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--brand-grey)", fontSize: 12 }}
            />

            <YAxis
              allowDecimals={false}
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--brand-grey)", fontSize: 12 }}
            />

            <Tooltip />

            <Legend />

            <Line
              type="monotone"
              dataKey="requests"
              name="Total Requests"
              stroke="var(--brand-primary)"
              strokeWidth={3}
              dot={false}
              activeDot={{ r: 6 }}
            />

            <Line
              type="monotone"
              dataKey="confirmed"
              name="Confirmed Requests"
              stroke="var(--brand-secondary)"
              strokeWidth={3}
              dot={false}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
