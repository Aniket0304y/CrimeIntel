import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid } from "recharts";
import api from "../services/api.js";

const WEEKDAYS = ["", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function AnalyticsPage() {
  const [category, setCategory] = useState([]);
  const [hourly, setHourly] = useState([]);
  const [weekday, setWeekday] = useState([]);
  const [trend, setTrend] = useState([]);

  useEffect(() => {
    api.get("/analytics/category-distribution").then(({ data }) => setCategory(data.distribution));
    api.get("/analytics/hourly-distribution").then(({ data }) => setHourly(data.distribution.map((d) => ({ hour: d._id, count: d.count }))));
    api.get("/analytics/weekday-distribution").then(({ data }) => setWeekday(data.distribution.map((d) => ({ day: WEEKDAYS[d._id], count: d.count }))));
    api.get("/analytics/crime-trends").then(({ data }) => setTrend(data.trend.map((d) => ({ label: `${d._id.month}/${d._id.year}`, count: d.count }))));
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-10">
      <h1 className="text-2xl font-bold">Analytics</h1>

      <ChartBlock title="Crime by Category">
        <BarChart data={category.map((c) => ({ name: c._id, count: c.count }))}>
          <XAxis dataKey="name" tick={{ fontSize: 10 }} />
          <YAxis /><Tooltip /><Bar dataKey="count" fill="#f59e0b" />
        </BarChart>
      </ChartBlock>

      <ChartBlock title="Crime by Hour of Day">
        <BarChart data={hourly}>
          <XAxis dataKey="hour" /><YAxis /><Tooltip /><Bar dataKey="count" fill="#fbbf24" />
        </BarChart>
      </ChartBlock>

      <ChartBlock title="Crime by Day of Week">
        <BarChart data={weekday}>
          <XAxis dataKey="day" /><YAxis /><Tooltip /><Bar dataKey="count" fill="#f59e0b" />
        </BarChart>
      </ChartBlock>

      <ChartBlock title="Crime Trend Over Time">
        <LineChart data={trend}>
          <CartesianGrid strokeDasharray="3 3" stroke="#182541" />
          <XAxis dataKey="label" /><YAxis /><Tooltip />
          <Line type="monotone" dataKey="count" stroke="#f59e0b" strokeWidth={2} />
        </LineChart>
      </ChartBlock>
    </div>
  );
}

function ChartBlock({ title, children }) {
  return (
    <div className="bg-navy-800 border border-navy-700 rounded-xl p-5">
      <h2 className="font-semibold mb-4">{title}</h2>
      <ResponsiveContainer width="100%" height={260}>{children}</ResponsiveContainer>
    </div>
  );
}
