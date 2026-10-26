# Privacy & Data Handling

## Anonymous Reporting

Citizens never create an account. The `crime_reports` collection has no
name, phone, email, or device-identifying field. The only link back to
a specific citizen is a one-way SHA-256 hash of a randomly generated
tracking token; the raw token is shown to the citizen exactly once in
the API response and is never logged or persisted server-side.

## Location Generalization

Submitted lat/lng is snapped to a ~500m grid cell (`gridCellId`) for all
analytics, heatmap, and hotspot computation. Raw coordinates are stored
for case-management purposes (visible to authorized officers/admins
only) but public/aggregate views operate on grid cells, not exact points.

## Public vs Restricted Information

| Data | Public | Officer | Admin |
|---|---|---|---|
| Aggregated heatmaps/hotspots | ✅ | ✅ | ✅ |
| Category/severity distributions | ✅ | ✅ | ✅ |
| Individual report description, exact coordinates | ❌ | ✅ (assigned cases) | ✅ |
| Reporter identity | Never stored | Never stored | Never stored |

## Retention & Access Control

- All admin/officer actions are written to `audit_logs`.
- RBAC middleware enforces role checks server-side on every route — the
  frontend route guards are a UX convenience only, not a security boundary.
- Rate limiting on the public report/track endpoints reduces abuse without
  requiring any citizen identity.
