import CrimeReport from "../models/CrimeReport.js";

export async function crimeTrends(req, res) {
  const trend = await CrimeReport.aggregate([
    {
      $group: {
        _id: { year: { $year: "$incidentDate" }, month: { $month: "$incidentDate" } },
        count: { $sum: 1 },
      },
    },
    { $sort: { "_id.year": 1, "_id.month": 1 } },
  ]);
  res.json({ trend });
}

export async function categoryDistribution(req, res) {
  const distribution = await CrimeReport.aggregate([
    { $group: { _id: "$category", count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);
  res.json({ distribution });
}

export async function hourlyDistribution(req, res) {
  const distribution = await CrimeReport.aggregate([
    { $group: { _id: { $hour: "$incidentDate" }, count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);
  res.json({ distribution });
}

export async function weekdayDistribution(req, res) {
  const distribution = await CrimeReport.aggregate([
    { $group: { _id: { $dayOfWeek: "$incidentDate" }, count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);
  res.json({ distribution });
}

export async function hotspotRanking(req, res) {
  const ranking = await CrimeReport.aggregate([
    { $group: { _id: "$gridCellId", count: { $sum: 1 }, lat: { $avg: "$lat" }, lng: { $avg: "$lng" } } },
    { $sort: { count: -1 } },
    { $limit: 20 },
  ]);
  res.json({ ranking });
}
