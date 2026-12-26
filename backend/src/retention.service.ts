import { Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown } from "@nestjs/common";
import { config } from "./config";
import { Db } from "./db.service";

const HOUR = 60 * 60 * 1000;

// Every place is erased a fixed number of days after it was recorded, so none is left after the season.
// The alert itself stays (who, when, who answered); only where is removed.
@Injectable()
export class Retention implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly log = new Logger("Retention");
  private timer?: NodeJS.Timeout;

  constructor(private readonly db: Db) {}

  onApplicationBootstrap() {
    void this.clean();
    this.timer = setInterval(() => void this.clean(), HOUR);
  }

  onApplicationShutdown() { clearInterval(this.timer); }

  async clean() {
    try {
      const places = await this.db.pool.query("DELETE FROM last_places WHERE captured_at < now() - $1 * interval '1 day'", [config.locationDays]);
      const alerts = await this.db.pool.query(
        `UPDATE alerts SET lat = NULL, lng = NULL, accuracy = NULL, location_captured_at = NULL, location = '', notes = ''
         WHERE created_at < now() - $1 * interval '1 day' AND (lat IS NOT NULL OR location <> '' OR notes <> '')`, [config.locationDays]);
      await this.db.pool.query("DELETE FROM sessions WHERE expires_at < now()");
      if (places.rowCount || alerts.rowCount) this.log.log(`Erased ${places.rowCount} places and the location of ${alerts.rowCount} alerts`);
    } catch (error: any) {
      this.log.error(`Cleaning will be tried again: ${error.message}`);
    }
  }
}
