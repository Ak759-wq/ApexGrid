import React from "react";
import { Link } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  ArrowRightLeft,
  Box,
} from "lucide-react";
import { color, season, last } from "./api";
import { useApp, useParam, Flag, Select } from "./ui";
import { grid } from "./cars";
import { pairs, teamIds, RacingSuit, Livery, TeamIndex } from "./Lineup";

function Total({ value, label }) {
  return (
    <div>
      <b>{value.toLocaleString("en-US")}</b>
      <span>{label}</span>
    </div>
  );
}
function TeamPoster({ team, drivers }) {
  return (
    <section
      className="poster"
      style={{ "--t": color(team.id) }}
      aria-label={team.name + " lineup"}
    >
      <div className="posterStage">
        <div className="speedLines">
          <img alt="" src="/logo.svg" />
        </div>
        <svg className="posterType" viewBox="0 0 1000 120" aria-hidden="true">
          <text x="0" y="110" textLength="1000" lengthAdjust="spacingAndGlyphs">
            {team.name.toUpperCase()}
          </text>
        </svg>
        {drivers.map((d, i) => (
          <div className={"suit suit" + i} key={d.id}>
            <RacingSuit driver={d} side={i} />
          </div>
        ))}
        <Link
          className="carLink"
          to={"/garage?team=" + team.id}
          aria-label={"Open " + grid[team.id][0] + " in 3D Garage"}
        >
          <Livery team={team.id} />
        </Link>
      </div>
      <div className="teamMates">
        {drivers.map((d) => (
          <Link to={"/drivers/" + d.id} key={d.id}>
            <div className="kitNumber">
              {d.number}
              <Flag code={d.country} />
            </div>
            <h2>
              {d.name}
              <ArrowUpRight />
            </h2>
            <div className="pilotTotals">
              <Total value={d.starts} label="Race starts" />
              <Total value={d.points} label="Career points" />
            </div>
          </Link>
        ))}
      </div>
      <div className="teamStrip">
        <Link to={"/constructors/" + team.id}>
          <span>Team summary</span>
          <strong>
            {team.name} <ArrowUpRight />
          </strong>
        </Link>
        <Total value={team.starts} label="Grands Prix" />
        <Total value={team.points} label="Team points" />
        <Total value={team.podiums} label="Podiums" />
        <Total value={team.titles} label="World titles" />
      </div>
    </section>
  );
}
export default function Teams() {
  const { db } = useApp();
  const [selected, change] = useParam("team", "mclaren");
  const team = teamIds.includes(selected) ? selected : teamIds[0];
  const drivers = Object.keys(pairs[team]).map((id) => db.drivers[id]);
  const step = (offset) =>
    change(
      teamIds[
        (teamIds.indexOf(team) + offset + teamIds.length) % teamIds.length
      ],
    );
  return (
    <div className="page teamShow">
      <div className="gridHeading">
        <div>
          <span>Provisional grid · {season}</span>
          <h1>Teams &amp; drivers</h1>
        </div>
        <div className="teamPick">
          <button aria-label="Previous team" onClick={() => step(-1)}>
            <ChevronLeft />
          </button>
          <Select
            label="Team"
            hide
            items={teamIds.map((id) => [id, db.teams[id].name])}
            value={team}
            onChange={change}
          />
          <button aria-label="Next team" onClick={() => step(1)}>
            <ChevronRight />
          </button>
        </div>
      </div>
      <TeamPoster key={team} team={db.teams[team]} drivers={drivers} />
      <div className="posterActions">
        <small>
          {grid[team][0]} · {last} imagery · Career totals through {last}
        </small>
        <Link to={"/garage?team=" + team}>
          <Box size={18} /> 3D Garage
        </Link>
        <Link to={"/compare?a=" + drivers[0].id + "&b=" + drivers[1].id}>
          <ArrowRightLeft size={18} /> Compare teammates
        </Link>
      </div>
      <div className="sectionLine">
        <h2>All teams</h2>
        <Link to="/constructors">
          Constructor archive <ArrowUpRight size={17} />
        </Link>
      </div>
      <TeamIndex current={team} />
    </div>
  );
}
