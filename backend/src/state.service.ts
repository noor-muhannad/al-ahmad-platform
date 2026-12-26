import { Injectable } from "@nestjs/common";
import { Audit } from "./audit.service";
import { STAFF, TEAM, User } from "./auth";
import { announcements, schedules } from "./content";
import { Db } from "./db.service";
import { open } from "./security";

const place = (lat: number | null, lng: number | null) => (lat === null || lng === null ? null : { lat, lng });

export function campaignView(row: any) {
  return row ? {
    id: row.id, name: row.name, code: row.code, hotel: row.hotel, gathering: row.gathering,
    hotelCoords: place(row.hotel_lat, row.hotel_lng), gatheringCoords: place(row.gathering_lat, row.gathering_lng),
    active: row.active, createdAt: row.created_at, updatedAt: row.updated_at
  } : null;
}

function group(campaign: ReturnType<typeof campaignView>) {
  if (!campaign) return null;
  const spot = (name: string, coords: any) => ({ ar: name, en: name, lat: coords?.lat ?? null, lng: coords?.lng ?? null });
  return {
    id: campaign.id, code: campaign.code, ar: campaign.name, en: campaign.name,
    hotel: spot(campaign.hotel, campaign.hotelCoords), gathering: spot(campaign.gathering, campaign.gatheringCoords)
  };
}

export const alertView = (row: any) => ({
  id: row.id, ownerPhone: row.username, campaignId: row.campaign_id || "", type: row.type, person: row.person, notes: row.notes,
  stage: row.stage, resolved: row.resolved, location: row.location,
  locationCoords: place(row.lat, row.lng) && { lat: row.lat, lng: row.lng, accuracy: row.accuracy || 0, capturedAt: row.location_captured_at || "" },
  responder: row.responder_name ? { name: row.responder_name, role: row.responder_role, at: row.accepted_at } : null,
  assigned: row.assigned_name ? { username: row.assigned_username, name: row.assigned_name, role: row.assigned_role } : null,
  reportedBy: row.reported_by, audience: row.audience, escalatedAt: row.escalated_at || "",
  pressedAt: row.pressed_at || "", createdAt: row.created_at, updatedAt: row.updated_at
});

@Injectable()
export class StateService {
  constructor(private readonly db: Db, private readonly audit: Audit) {}

  // The app's working data. Older finished alerts are left out so the reply stays small all season.
  async forUser(user: User) {
    const staff = STAFF.includes(user.role);
    const [alerts, reads, profile, campaign, contacts, health, medical, campaigns, team] = await Promise.all([
      this.alerts(user),
      this.db.many("SELECT announcement_id FROM announcement_reads WHERE account_id = $1", [user.id]),
      this.db.one("SELECT * FROM profiles WHERE account_id = $1", [user.id]),
      user.campaignId ? this.db.one("SELECT * FROM campaigns WHERE id = $1", [user.campaignId]) : undefined,
      this.contacts(user.campaignId, user.id),
      this.db.one("SELECT illness, medications, password_hash IS NOT NULL AS has_password FROM accounts WHERE id = $1", [user.id]),
      this.db.one("SELECT version FROM medical_list"),
      user.role === "admin" ? this.db.many("SELECT * FROM campaigns ORDER BY active DESC, name") : undefined,
      user.role === "admin" || (user.role === "contractor" && user.campaignId)
        ? this.db.many("SELECT username, display_name AS name, role, campaign_id AS \"campaignId\" FROM accounts WHERE active AND role = ANY($1) AND ($2::text IS NULL OR campaign_id = $2) ORDER BY display_name LIMIT 500", [TEAM, user.role === "admin" ? null : user.campaignId])
        : undefined
    ]);
    const roster = staff ? await this.pilgrims(user, alerts.map((row) => row.account_id)) : null;
    if (staff) await this.audit.viewed(user, "view_pilgrims", user.campaignId || "all");
    const view = campaignView(campaign);
    return {
      group: group(view), campaign: view, campaigns: campaigns?.map(campaignView),
      features: { cards: true, pagedAccounts: true, live: true, medicalPoints: true, assign: true },
      medicalVersion: medical?.version ?? 0,
      pilgrims: roster?.list, pilgrimsTotal: roster?.total,
      contacts, team,
      currentAccount: {
        username: user.username, displayName: user.displayName, phone: user.phone, role: user.role, campaignId: user.campaignId, age: user.age,
        gender: user.gender, illness: open(health?.illness), medications: open(health?.medications), mustChangePassword: user.mustChangePassword, hasPassword: health?.has_password
      },
      announcements, schedules,
      alerts: alerts.map(alertView),
      reads: reads.map((row) => row.announcement_id),
      profile: profile ? {
        nameAr: profile.name_ar, nameEn: profile.name_en, phone: profile.contact_phone, room: profile.room,
        passport: open(profile.passport), conditions: open(profile.conditions), updatedAt: profile.updated_at
      } : null,
      updatedAt: new Date().toISOString()
    };
  }

  // Women are shown the female guide first.
  contacts(campaignId: string, exceptId: string | null, gender = "") {
    if (!campaignId) return Promise.resolve([]);
    return this.db.many(
      `SELECT a.display_name AS name, a.role, a.phone FROM accounts a
       WHERE a.campaign_id = $1 AND a.active AND a.phone <> '' AND a.id IS DISTINCT FROM $2 AND a.role = ANY($3)
       ORDER BY CASE WHEN a.role = 'contractor' THEN 2
         WHEN a.role = 'femaleGuide' AND COALESCE((SELECT gender FROM accounts WHERE id = $2), $4) = 'female' THEN 0 ELSE 1 END, a.display_name`,
      [campaignId, exceptId, TEAM, gender]);
  }

  private alerts(user: User) {
    if (user.role !== "admin" && TEAM.includes(user.role) && !user.campaignId) return Promise.resolve([]);
    const [scope, values] = user.role === "admin" ? ["true", []] : TEAM.includes(user.role) ? ["al.campaign_id = $1", [user.campaignId]] : ["al.account_id = $1", [user.id]];
    const part = (resolved: boolean, limit: number) =>
      `(SELECT al.*, a.username FROM alerts al JOIN accounts a ON a.id = al.account_id WHERE ${scope} AND al.resolved = ${resolved} ORDER BY al.created_at DESC LIMIT ${limit})`;
    return this.db.many(`${part(false, 200)} UNION ALL ${part(true, 30)} ORDER BY resolved, created_at DESC`, values as unknown[]);
  }

  private async pilgrims(user: User, alertOwners: string[]) {
    if (user.role !== "admin" && !user.campaignId) return { list: [], total: 0 };
    const all = user.role === "admin";
    const scope = all ? "$1::text IS NULL" : "a.campaign_id = $1";
    const campaign = all ? null : user.campaignId;
    const [rows, count] = await Promise.all([
      this.db.many(
        `SELECT a.id, a.username, a.display_name, a.phone, a.campaign_id, a.age, a.gender, a.illness, a.medications, p.contact_phone, p.name_ar, p.name_en, p.room,
                lp.lat, lp.lng, lp.accuracy, lp.captured_at
         FROM accounts a LEFT JOIN profiles p ON p.account_id = a.id LEFT JOIN last_places lp ON lp.account_id = a.id
         WHERE a.role = 'pilgrim' AND a.active AND ${scope}
           AND (a.id = ANY($2::uuid[]) OR a.id IN (SELECT id FROM accounts a WHERE a.role = 'pilgrim' AND a.active AND ${scope} ORDER BY a.display_name, a.id LIMIT $3))
         ORDER BY a.display_name, a.id`, [campaign, alertOwners, all ? 100 : 500]),
      this.db.one(`SELECT count(*)::int AS total FROM accounts a WHERE a.role = 'pilgrim' AND a.active AND ${scope}`, [campaign])
    ]);
    return {
      total: count.total,
      list: rows.map((row, index) => {
        const illness = open(row.illness);
        const medications = open(row.medications);
        return {
          id: `P-${String(index + 1).padStart(4, "0")}`, username: row.username,
          ar: row.name_ar || row.display_name, en: row.name_en || row.display_name, room: row.room || "-", status: "ok",
          phone: row.phone || row.contact_phone || "", campaignId: row.campaign_id || "", age: row.age, gender: row.gender,
          lastPlace: row.captured_at ? { lat: row.lat, lng: row.lng, accuracy: row.accuracy, capturedAt: row.captured_at } : null,
          illness, medications, needs: illness || medications || "none"
        };
      })
    };
  }
}
