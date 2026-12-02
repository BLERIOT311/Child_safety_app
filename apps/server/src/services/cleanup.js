// Deletes old positions and alerts so the server doesn't keep a child's
// movements forever (promised in the privacy policy).
const { pool } = require('../db');

function retentionDays() {
  return Number(process.env.LOCATION_RETENTION_DAYS) || 30;
}

async function deleteOldData() {
  const days = retentionDays();
  const locations = await pool.query(
    `DELETE FROM locations
     WHERE recorded_at < now() - make_interval(days => $1)
       -- keep each device's newest position so the map isn't empty
       AND id NOT IN (SELECT DISTINCT ON (device_id) id FROM locations ORDER BY device_id, recorded_at DESC, id DESC)`,
    [days]
  );
  const alerts = await pool.query('DELETE FROM alerts WHERE created_at < now() - make_interval(days => $1)', [days]);
  return { locations: locations.rowCount, alerts: alerts.rowCount };
}

// Runs once at start-up, then every 6 hours.
function scheduleCleanup() {
  const run = () =>
    deleteOldData()
      .then((n) => (n.locations || n.alerts) && console.log(`Cleanup: removed ${n.locations} positions, ${n.alerts} alerts`))
      .catch((err) => console.error('Cleanup failed:', err.message));
  run();
  return setInterval(run, 6 * 60 * 60 * 1000).unref();
}

module.exports = { deleteOldData, scheduleCleanup, retentionDays };
