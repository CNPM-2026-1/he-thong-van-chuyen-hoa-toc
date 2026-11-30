-- Sprint 2 change: GPS tracking is no longer part of the backend scope.
-- Keep trip scheduling and status history; remove only vehicle telemetry history.
DROP TABLE IF EXISTS "trip_locations";
