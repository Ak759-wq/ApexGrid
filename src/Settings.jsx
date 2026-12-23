import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useApp, Head, Select, Save, Portrait } from "./ui";
import { Timezone } from "./Weekend";
import { season } from "./api";
const url = import.meta.env.VITE_SUPABASE_URL,
  key = import.meta.env.VITE_SUPABASE_ANON_KEY;
function Auth() {
  const { prefs, setPrefs } = useApp(),
    [client, use] = useState(),
    [user, set] = useState(),
    [msg, say] = useState("");
  useEffect(() => {
    let sub;
    import("@supabase/supabase-js").then(({ createClient }) => {
      const c = createClient(url, key);
      use(c);
      sub = c.auth.onAuthStateChange((_, s) => set(s?.user)).data.subscription;
    });
    return () => sub?.unsubscribe();
  }, []);
  async function submit(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget),
      action = e.nativeEvent.submitter.value,
      email = f.get("email"),
      password = f.get("password");
    const { error } =
      action === "reset"
        ? await client.auth.resetPasswordForEmail(email, {
            redirectTo: location.href,
          })
        : action === "change"
          ? await client.auth.updateUser({ password })
          : await client.auth[action]({ email, password });
    say(
      error?.message ||
        "Request successful. Check your email if confirmation is needed.",
    );
  }
  async function sync(save) {
    const { data, error } = save
      ? await client.from("profiles").upsert({ id: user.id, settings: prefs })
      : await client
          .from("profiles")
          .select("settings")
          .eq("id", user.id)
          .single();
    if (data?.settings) setPrefs(data.settings);
    say(error?.message || "Profile synced.");
  }
  return (
    client && (
      <form className="panel block" onSubmit={submit}>
        <h2>{user?.email || "Account"}</h2>
        <div className="tools">
          {!user && (
            <input type="email" placeholder="Email" required name="email" />
          )}
          <input name="password" placeholder="Password" type="password" />
          {user ? (
            <>
              <button value="change">Change password</button>
              <button type="button" onClick={() => sync(true)}>
                Save to cloud
              </button>
              <button type="button" onClick={() => sync(false)}>
                Load from cloud
              </button>
              <button type="button" onClick={() => client.auth.signOut()}>
                Sign out
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (confirm("Delete your account permanently?")) {
                    const { error } = await client.rpc("delete_account");
                    if (error) say(error.message);
                    else {
                      setPrefs({});
                      client.auth.signOut();
                    }
                  }
                }}
              >
                Delete account
              </button>
            </>
          ) : (
            <>
              <button value="signInWithPassword">Sign in</button>
              <button value="signUp">Register</button>
              <button value="reset">Reset password</button>
              <button
                type="button"
                onClick={() =>
                  client.auth.signInWithOAuth({
                    provider: "google",
                    options: { redirectTo: location.href },
                  })
                }
              >
                Google
              </button>
            </>
          )}
        </div>
        <p>{msg}</p>
      </form>
    )
  );
}
export default function Settings() {
  const { db, prefs, patch } = useApp();
  return (
    <div className="page">
      <Head
        tag="Profile"
        image="/studio/edition-0.webp"
        title={prefs.name || "My ApexGrid"}
        desc="Preferences and favourites are saved on this device."
      />
      {url && key && <Auth />}
      <div className="two">
        <section className="panel">
          <h2>Preferences</h2>
          <div className="fields">
            <label>
              <small>Display name</small>
              <input
                maxLength={40}
                value={prefs.name || ""}
                placeholder="Your name"
                onChange={(e) => patch({ name: e.target.value })}
              />
            </label>
            <Select
              label="Profile image"
              value={prefs.avatar || ""}
              onChange={(avatar) => patch({ avatar })}
              items={[
                ["", "Default"],
                ...db.seasons[season].drivers.map((d) => [
                  d.id,
                  db.drivers[d.id].name,
                ]),
              ]}
            />
            <Select
              label="Race notifications"
              value={prefs.alerts === false ? "Off" : "On"}
              items={["On", "Off"]}
              onChange={(x) => patch({ alerts: x === "On" })}
            />
            <label>
              <small>Session times</small>
              <Timezone />
            </label>
          </div>
        </section>
        <section className="panel">
          <h2>Favourites & saved views</h2>
          {Object.entries(prefs.saved || {}).map(([to, label]) => (
            <div className="spread" key={to}>
              <Link to={to}>{label}</Link>
              <Save label={label} to={to} />
            </div>
          ))}
          {!Object.keys(prefs.saved || {}).length && (
            <p>
              Use the heart on a driver, team, race or circuit, or bookmark a
              comparison or simulation.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
