import React, { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowRightLeft, ChevronDown, Search, X, Check } from "lucide-react";
import { useApp, Flag, Share, Portrait } from "./ui";
import { norm, last } from "./api";
import { RacingSuit, Livery, pairs } from "./Lineup";

const onGrid = (d) => Boolean(pairs[d.team]?.[d.id]);

function DriverPicker({ current, opponent, select, close }) {
  const { db } = useApp();
  const modal = useRef(null);
  const [query, setQuery] = useState("");
  const [count, show] = useState(30);
  useEffect(() => {
    const el = modal.current;
    if (el.showModal) el.showModal();
    else el.setAttribute("open", "");
    el.querySelector("input").focus();
    return () => el.close?.();
  }, []);
  const rows = Object.values(db.drivers)
    .filter(
      (d) =>
        d.id !== opponent.id &&
        norm(d.name + " " + (onGrid(d) ? db.teams[d.team].name : "")).includes(
          norm(query),
        ),
    )
    .sort(
      (a, b) =>
        Number(onGrid(b)) - Number(onGrid(a)) ||
        b.wins - a.wins ||
        a.name.localeCompare(b.name),
    );
  return (
    <dialog
      ref={modal}
      className="driverPicker"
      aria-label="Choose a driver"
      onCancel={close}
      onClick={(e) => {
        if (e.target === modal.current) close();
      }}
    >
      <div>
        <div className="spread">
          <h2>Choose a driver</h2>
          <button aria-label="Close driver picker" onClick={close}>
            <X />
          </button>
        </div>
        <label>
          <Search size={19} />
          <input
            aria-label="Find a driver"
            placeholder="Search the grid or archive"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              show(30);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && rows.length) select(rows[0].id);
            }}
          />
        </label>
        <div className="pickerRows" key={query}>
          {!rows.length && <p>No matches. Try another driver.</p>}
          {rows.slice(0, count).map((d) => (
            <button
              key={d.id}
              onClick={() => select(d.id)}
              aria-pressed={d.id === current.id}
            >
              <Portrait id={d.id} />
              <span>
                {d.name}
                <small>
                  {onGrid(d) ? db.teams[d.team].name : d.first + "–" + d.last}
                </small>
              </span>
              {current.id === d.id ? (
                <Check size={20} />
              ) : (
                <Flag code={d.country} />
              )}
            </button>
          ))}
          {count < rows.length && (
            <button onClick={() => show(count + 50)}>Show more drivers</button>
          )}
        </div>
      </div>
    </dialog>
  );
}

export default function Duel({ drivers, change, palette }) {
  const { db } = useApp();
  const [editing, edit] = useState(null);
  return (
    <>
      <div className="gridHeading">
        <div>
          <span>Driver comparison</span>
          <h1>Head-to-Head</h1>
        </div>
        <Share label={drivers.map((d) => d.name).join(" vs ")} />
      </div>
      <div className="duel">
        {drivers.map((d, i) => {
          const first = d.name.endsWith(d.surname)
            ? d.name.slice(0, -d.surname.length).trim()
            : "";
          const surname = first ? d.surname : d.name;
          return (
            <div
              className={"duelHalf side" + i}
              key={i}
              style={{ "--t": palette[i] }}
            >
              <div className="duelBackdrop" />
              <div className="ghostNumber" aria-hidden="true">
                {d.number}
              </div>
              <div className="duelPhoto">
                <RacingSuit key={d.id} driver={d} side={i} />
              </div>
              {onGrid(d) && (
                <Livery team={d.team} key={d.team} reverse={Boolean(i)} />
              )}
              <div className="duelInfo">
                <div className="duelKicker">
                  <Flag code={d.country} />
                  {onGrid(d) ? db.teams[d.team].name : d.first + "–" + d.last}
                </div>
                <Link
                  className="duelName"
                  style={{ "--first": Math.max(1, first.length) }}
                  to={"/drivers/" + d.id}
                >
                  {first}
                  <strong style={{ "--length": Math.max(10, surname.length) }}>
                    {surname}
                  </strong>
                </Link>
                <button
                  aria-label={"Change driver " + (i + 1)}
                  onClick={() => edit(i)}
                >
                  Change driver <ChevronDown size={16} />
                </button>
              </div>
            </div>
          );
        })}
        <div className="duelMiddle">
          <em>VS</em>
          <button
            aria-label="Swap drivers"
            title="Swap drivers"
            onClick={() => {
              change[0](drivers[1].id);
              change[1](drivers[0].id);
            }}
          >
            <ArrowRightLeft />
          </button>
        </div>
      </div>
      <small className="duelNote">
        Career data through {last}
        {drivers.some(onGrid) ? " · 2026 team imagery" : ""}
      </small>
      {editing !== null && (
        <DriverPicker
          current={drivers[editing]}
          opponent={drivers[1 - editing]}
          select={(id) => {
            change[editing](id);
            edit(null);
          }}
          close={() => edit(null)}
        />
      )}
    </>
  );
}
