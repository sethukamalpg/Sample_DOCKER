import { useEffect, useMemo, useState } from "react";
import { supabase } from "./supabase";

const filters = ["all", "open", "in-progress", "done"];
const statusLabels = { open: "To do", "in-progress": "In progress", done: "Completed" };

function AuthPage({ onAuthenticated }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [resendAvailable, setResendAvailable] = useState(false);
  const [emailRateLimited, setEmailRateLimited] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setNotice("");
    setEmailRateLimited(false);
    setResendAvailable(false);

    try {
      if (mode === "register") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: form.email.trim(),
          password: form.password,
          options: { data: { name: form.name.trim() } },
        });
        if (signUpError) throw signUpError;
        if (data.session) {
          onAuthenticated(data.user);
        } else {
          setNotice("Account created. Check your email to confirm it, then sign in.");
          setMode("login");
        }
      } else {
        const { data, error: signInError } = await supabase.auth.signInWithPassword({
          email: form.email.trim(),
          password: form.password,
        });
        if (signInError) throw signInError;
        onAuthenticated(data.user);
      }
    } catch (submitError) {
      const message = submitError.message || "Unable to continue. Please try again.";
      if (message.toLowerCase().includes("email not confirmed")) {
        setError("Your email is not confirmed yet. Open the confirmation email or resend it below.");
        setResendAvailable(true);
        setEmailRateLimited(false);
      } else if (message.toLowerCase().includes("invalid login credentials")) {
        setError("Email or password is incorrect. Check your details, or reset your password if needed.");
        setResendAvailable(false);
        setEmailRateLimited(false);
      } else {
        const rateLimited = submitError.status === 429
          || submitError.code === "over_email_send_rate_limit"
          || message.toLowerCase().includes("email rate limit");
        setError(rateLimited
          ? "Supabase has temporarily rate-limited confirmation emails. Wait before trying again, or confirm the user in Supabase Dashboard → Authentication → Users."
          : message);
        setResendAvailable(false);
        setEmailRateLimited(rateLimited);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function resendConfirmation() {
    setSubmitting(true);
    setError("");
    setNotice("");
    setEmailRateLimited(false);
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email: form.email.trim(),
      });
      if (resendError) {
        const rateLimited = resendError.status === 429
          || resendError.code === "over_email_send_rate_limit"
          || resendError.message?.toLowerCase().includes("email rate limit");
        setEmailRateLimited(Boolean(rateLimited));
        setResendAvailable(!rateLimited);
        setError(rateLimited
          ? "Supabase has temporarily rate-limited confirmation emails. Wait before trying again, or confirm the user in Supabase Dashboard → Authentication → Users."
          : resendError.message || "Unable to resend the confirmation email.");
      } else {
        setNotice("Confirmation email sent. Check your inbox and spam folder.");
        setResendAvailable(false);
      }
    } catch (resendError) {
      setError(resendError.message || "Unable to resend the confirmation email.");
    } finally {
      setSubmitting(false);
    }
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setError("");
    setNotice("");
    setResendAvailable(false);
    setEmailRateLimited(false);
  }

  return (
    <main className="auth-shell">
      <section className="auth-brand-panel">
        <a className="brand" href="/" aria-label="Taskflow home"><span className="brand-mark">t</span><span>taskflow</span></a>
        <div className="auth-message">
          <p className="eyebrow">YOUR PERSONAL WORKSPACE</p>
          <h1>Make room for <span>great work.</span></h1>
          <p>A calm place to capture tasks, keep momentum, and get things done.</p>
        </div>
        <div className="auth-art" aria-hidden="true">
          <span className="art-dot dot-one" /><span className="art-dot dot-two" />
          <div className="art-card"><span className="art-check">✓</span><div><b>Plan the week</b><small>4 of 6 tasks done</small></div></div>
        </div>
      </section>
      <section className="auth-form-panel">
        <div className="auth-form-card">
          <p className="eyebrow">{mode === "login" ? "WELCOME BACK" : "CREATE YOUR ACCOUNT"}</p>
          <h2>{mode === "login" ? "Sign in to Taskflow" : "Start working with Taskflow"}</h2>
          <p className="auth-subtitle">{mode === "login" ? "Enter your details to open your workspace." : "A few details and your workspace is ready."}</p>
          <form onSubmit={submit}>
            {mode === "register" && (
              <>
                <label className="field-label" htmlFor="name">Name</label>
                <input id="name" className="text-input auth-input" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Your name" maxLength={80} required autoComplete="name" />
              </>
            )}
            <label className="field-label" htmlFor="email">Email address</label>
            <input id="email" className="text-input auth-input" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@example.com" maxLength={160} required autoComplete="email" />
            <label className="field-label" htmlFor="password">Password</label>
            <input id="password" className="text-input auth-input" type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder={mode === "login" ? "Enter your password" : "At least 8 characters"} minLength={mode === "register" ? 8 : undefined} maxLength={72} required autoComplete={mode === "login" ? "current-password" : "new-password"} />
            {error && <p className="error-message" role="alert">{error}</p>}
            {notice && <p className="success-message" role="status">{notice}</p>}
            {resendAvailable && (
              emailRateLimited
                ? <p className="auth-help">Email delivery is temporarily rate-limited. Wait before requesting another email.</p>
                : <button type="button" className="demo-button" onClick={resendConfirmation} disabled={submitting}>
                    Resend confirmation email
                  </button>
            )}
            <button className="primary-button auth-submit" disabled={submitting}>{submitting ? "Please wait..." : mode === "login" ? "Sign in" : "Create account"} <span>→</span></button>
          </form>
          {mode === "login" ? (
            <p className="auth-switch">New to Taskflow? <button type="button" onClick={() => switchMode("register")}>Create an account</button></p>
          ) : (
            <p className="auth-switch">Already have an account? <button type="button" onClick={() => switchMode("login")}>Sign in</button></p>
          )}
        </div>
      </section>
    </main>
  );
}

function App() {
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ title: "", description: "", status: "open" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user || null);
      setAuthChecking(false);
    });
    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null);
      setAuthChecking(false);
    });
    return () => subscription.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    supabase
      .from("items")
      .select("id,title,description,status,created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data, error: loadError }) => {
        if (loadError) setError(loadError.message);
        else setItems(data || []);
      })
      .finally(() => setLoading(false));
  }, [user]);

  const visibleItems = useMemo(() => {
    const search = query.trim().toLowerCase();
    return items.filter((item) => {
      const matchesStatus = filter === "all" || item.status === filter;
      const matchesSearch = !search || item.title.toLowerCase().includes(search) || item.description.toLowerCase().includes(search);
      return matchesStatus && matchesSearch;
    });
  }, [items, filter, query]);

  const completedCount = items.filter((item) => item.status === "done").length;

  function startCreate() {
    setEditing(null);
    setForm({ title: "", description: "", status: "open" });
    setError("");
  }

  function startEdit(item) {
    setEditing(item.id);
    setForm({ title: item.title, description: item.description, status: item.status });
    setError("");
  }

  async function saveItem(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const values = { title: form.title.trim(), description: form.description.trim(), status: form.status };
      if (!values.title) throw new Error("Task name is required.");
      if (editing) {
        const { data, error: updateError } = await supabase.from("items").update(values).eq("id", editing).eq("user_id", user.id).select("id,title,description,status,created_at").single();
        if (updateError) throw updateError;
        setItems((current) => current.map((item) => item.id === data.id ? data : item));
      } else {
        const { data, error: insertError } = await supabase.from("items").insert({ ...values, user_id: user.id }).select("id,title,description,status,created_at").single();
        if (insertError) throw insertError;
        setItems((current) => [data, ...current]);
      }
      startCreate();
    } catch (saveError) {
      setError(saveError.message || "Unable to save the task.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteItem(id) {
    if (!window.confirm("Delete this task? This action can't be undone.")) return;
    const { error: deleteError } = await supabase.from("items").delete().eq("id", id).eq("user_id", user.id);
    if (deleteError) setError(deleteError.message);
    else setItems((current) => current.filter((item) => item.id !== id));
  }

  async function logout() {
    await supabase.auth.signOut();
    setUser(null);
    setItems([]);
  }

  if (authChecking) return <main className="loading-app"><span className="loading-spinner" /> Loading workspace...</main>;
  if (!user) return <AuthPage onAuthenticated={setUser} />;

  const displayName = user.user_metadata?.name || user.email?.split("@")[0] || "Your workspace";

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Taskflow home"><span className="brand-mark">t</span><span>taskflow</span></a>
        <div className="topbar-actions"><span className="topbar-note"><span className="live-dot" /> {displayName}</span><button className="logout-button" onClick={logout}>Sign out</button></div>
      </header>
      <section className="welcome">
        <div><p className="eyebrow">YOUR PERSONAL WORKSPACE</p><h1>Make room for <span>great work.</span></h1><p className="welcome-copy">A little structure goes a long way. What are you working on?</p></div>
        <div className="progress-card"><div className="progress-icon">✳</div><div><strong>{completedCount} <span>/ {items.length}</span></strong><small>tasks completed</small></div><div className="progress-track"><span style={{ width: `${items.length ? (completedCount / items.length) * 100 : 0}%` }} /></div></div>
      </section>
      <section className="workspace">
        <div className="task-column">
          <div className="section-heading"><div><p className="eyebrow">THE BIG PICTURE</p><h2>Your tasks <span className="count-badge">{items.length}</span></h2></div><button className="primary-button mobile-add" onClick={startCreate}>＋ New task</button></div>
          <label className="search-box"><span aria-hidden="true">⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search your tasks..." aria-label="Search tasks" />{query && <button type="button" className="clear-search" onClick={() => setQuery("")} aria-label="Clear search">×</button>}</label>
          <nav className="filter-tabs" aria-label="Filter tasks by status">{filters.map((value) => <button type="button" key={value} className={filter === value ? "filter-tab active" : "filter-tab"} onClick={() => setFilter(value)}>{value === "all" ? "All tasks" : statusLabels[value]}{value === "all" && <span>{items.length}</span>}</button>)}</nav>
          <div className="task-list">
            {loading ? <div className="empty-state"><span className="loading-spinner" /> Loading tasks...</div> : visibleItems.length ? visibleItems.map((item) => (
              <article className="task-card" key={item.id}>
                <span className={`status-mark ${item.status}`} aria-hidden="true">{item.status === "done" ? "✓" : item.status === "in-progress" ? "↻" : ""}</span>
                <div className="task-content"><div className="task-title-row"><h3 className={item.status === "done" ? "completed-title" : ""}>{item.title}</h3><span className={`status-pill ${item.status}`}>{statusLabels[item.status]}</span></div><p>{item.description || "No description added."}</p><small>Added {new Date(item.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</small></div>
                <div className="task-actions"><button type="button" onClick={() => startEdit(item)} aria-label={`Edit ${item.title}`} title="Edit task">✎</button><button type="button" onClick={() => deleteItem(item.id)} aria-label={`Delete ${item.title}`} title="Delete task">⌫</button></div>
              </article>
            )) : <div className="empty-state"><span className="empty-icon">✳</span><strong>{query ? "No matching tasks" : "Nothing on your plate"}</strong><p>{query ? "Try another search or filter." : "Create a task to get the ball rolling."}</p></div>}
          </div>
        </div>
        <aside className="sidebar">
          <div className="form-card">
            <div className="form-card-heading"><span className="form-icon">{editing ? "✎" : "＋"}</span><div><p className="eyebrow">{editing ? "MAKE A CHANGE" : "START SOMEWHERE"}</p><h2>{editing ? "Edit task" : "New task"}</h2></div></div>
            <form onSubmit={saveItem}>
              <label className="field-label" htmlFor="title">Task name</label><input id="title" className="text-input" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="e.g. Sketch out new ideas" maxLength={120} required />
              <label className="field-label" htmlFor="description">A few details <span>OPTIONAL</span></label><textarea id="description" className="text-input description-input" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Add a note to future-you..." maxLength={500} rows={4} />
              <label className="field-label" htmlFor="status">Status</label><select id="status" className="text-input status-select" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>{filters.slice(1).map((value) => <option key={value} value={value}>{statusLabels[value]}</option>)}</select>
              {error && <p className="error-message" role="alert">{error}</p>}
              <div className="form-actions">{editing && <button type="button" className="cancel-button" onClick={startCreate}>Cancel</button>}<button className="primary-button submit-button" disabled={saving}>{saving ? "Saving..." : editing ? "Save changes" : "Add task"} <span>→</span></button></div>
            </form>
          </div>
          <div className="tip-card"><span>✦</span><div><strong>A small reminder</strong><p>Progress, not perfection. One task at a time.</p></div></div>
        </aside>
      </section>
      <footer>Made for getting things done <span>✳</span></footer>
    </main>
  );
}

export default App;
