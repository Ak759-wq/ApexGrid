import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { color } from "./api";
import { useApp, Portrait } from "./ui";
import { grid } from "./cars";

// The pose and livery belong together. Keep the media keys tied to the
// published pair, independent of how many drivers appear in live standings.
export const pairs = {
  mclaren: { "oscar-piastri": "oscpia01", "lando-norris": "lannor01" },
  "aston-martin": { "fernando-alonso": "feralo01", "lance-stroll": "lanstr01" },
  ferrari: { "charles-leclerc": "chalec01", "lewis-hamilton": "lewham01" },
  "red-bull": { "max-verstappen": "maxver01", "isack-hadjar": "isahad01" },
  mercedes: { "george-russell": "georus01", "kimi-antonelli": "andant01" },
  williams: { "alexander-albon": "alealb01", "carlos-sainz-jr": "carsai01" },
  alpine: { "pierre-gasly": "piegas01", "franco-colapinto": "fracol01" },
  haas: { "oliver-bearman": "olibea01", "rafael-camara": "rafcam01" },
  audi: { "nico-hulkenberg": "nichul01", "gabriel-bortoleto": "gabbor01" },
  "racing-bulls": { "liam-lawson": "lialaw01", "arvid-lindblad": "arvlin01" },
  cadillac: { "sergio-perez": "serper01", "valtteri-bottas": "valbot01" },
};
export const teamIds = Object.keys(pairs);
const folder = (id) =>
  id === "red-bull" ? "redbullracing" : id.replaceAll("-", "");
const media = (team, size, year = 2026) =>
  "https://media.formula1.com/image/upload/" +
  size +
  "/q_auto/v1740000001/common/f1/" +
  year +
  "/" +
  team +
  "/";
export function TeamMark({ team }) {
  const [failed, setFailed] = useState(false);
  if (!Object.hasOwn(pairs, team) || failed)
    return <i className="constructorColor" />;
  const t = folder(team);
  const year = ["audi", "cadillac"].includes(t) ? 2026 : 2025;
  const variant = t === "ferrari" ? "light" : "white";
  return (
    <img
      className="constructorMark"
      src={media(t, "c_fit,h_64", year) + year + t + "logo" + variant + ".webp"}
      onError={() => setFailed(true)}
      loading="lazy"
      alt=""
    />
  );
}
export function RacingSuit({ driver, side, loading, className = "" }) {
  const [failed, error] = useState(false);
  const code = pairs[driver.team]?.[driver.id];
  if (!code || failed)
    return (
      <div className="archivePose">
        <Portrait id={driver.id} />
      </div>
    );
  const t = folder(driver.team);
  return (
    <img
      className={"racePose " + className}
      loading={loading}
      alt={driver.name}
      onError={() => error(true)}
      src={
        media(t, "c_fill,w_720") +
        code +
        "/2026" +
        t +
        code +
        (side ? "right" : "left") +
        ".webp"
      }
    />
  );
}
export function Livery({ team, lazy, reverse = false }) {
  const t = folder(team);
  const [failed, error] = useState(false);
  return (
    <img
      className={failed ? "livery photoCar" : "livery"}
      loading={lazy ? "lazy" : "eager"}
      alt={grid[team][0]}
      onError={() => error(true)}
      src={
        failed
          ? "/photos/team-" + team + ".webp"
          : media(t, "c_lfill,w_1600") +
            "2026" +
            t +
            (reverse ? "carleft.webp" : "carright.webp")
      }
    />
  );
}
export function TeamIndex({ ids = teamIds, current }) {
  const { db } = useApp();
  return (
    <div className="teamIndex">
      {ids.map((id) => (
        <Link
          key={id}
          to={"/teams?team=" + id}
          style={{ "--t": color(id) }}
          aria-current={current === id ? "true" : undefined}
          onClick={() => {
            if (current) window.scrollTo({ top: 0, behavior: "instant" });
          }}
        >
          <div>
            <h3>{db.teams[id].name}</h3>
            <ArrowUpRight size={21} />
          </div>
          <span>
            {Object.keys(pairs[id])
              .map((d) => db.drivers[d].surname)
              .join("  /  ")}
          </span>
          <Livery team={id} lazy />
        </Link>
      ))}
    </div>
  );
}
