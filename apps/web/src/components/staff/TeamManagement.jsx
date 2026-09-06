"use client";

import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { apiRequest } from "../../lib/api-client.js";

const roles = ["platform-admin", "marketing-manager", "sales-manager", "sales-employee"];

export default function TeamManagement({ locale, dictionary }) {
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [invitationUrl, setInvitationUrl] = useState("");

  useEffect(() => {
    apiRequest("/staff/users").then(data => setUsers(data.users)).catch(() => setError(dictionary.team.loadError));
  }, [dictionary.team.loadError]);

  async function refreshUsers() {
    setIsRefreshing(true);
    setError("");
    try {
      const data = await apiRequest("/staff/users");
      setUsers(data.users);
    } catch {
      setError(dictionary.team.loadError);
    } finally {
      setIsRefreshing(false);
    }
  }

  async function invite(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setError("");
    setInvitationUrl("");
    setIsSubmitting(true);
    const form = new FormData(formElement);
    try {
      const data = await apiRequest("/staff/invitations", {
        method: "POST",
        body: JSON.stringify({ email: form.get("email"), displayName: form.get("displayName"), role: form.get("role") }),
      });
      setInvitationUrl(`${window.location.origin}/${locale}/staff/accept-invitation/${data.token}`);
      formElement.reset();
    } catch (requestError) {
      setError(requestError.message || dictionary.team.actionError);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function changeStatus(user) {
    setError("");
    try {
      const data = await apiRequest(`/staff/users/${user.id}/status`, {
        method: "PATCH", body: JSON.stringify({ isActive: !user.isActive }),
      });
      setUsers(current => current.map(item => item.id === user.id ? data.user : item));
    } catch (requestError) {
      setError(requestError.message || dictionary.team.actionError);
    }
  }

  return (
    <section className="team-section" id="users">
      <div className="team-header"><h2>{dictionary.team.title}</h2><button className="refresh-button" type="button" onClick={refreshUsers} disabled={isRefreshing}><RefreshCw className={isRefreshing ? "spin" : ""} size={17} />{isRefreshing ? dictionary.team.refreshing : dictionary.team.refresh}</button></div>
      <form className="invite-form" onSubmit={invite}>
        <h3>{dictionary.team.invite}</h3>
        <label>{dictionary.team.name}<input name="displayName" required maxLength={120} /></label>
        <label>{dictionary.team.email}<input name="email" type="email" required maxLength={320} /></label>
        <label>{dictionary.team.role}
          <select name="role">{roles.map(role => <option key={role} value={role}>{dictionary.roles[role]}</option>)}</select>
        </label>
        <button type="submit" disabled={isSubmitting}>{isSubmitting ? dictionary.team.sending : dictionary.team.send}</button>
      </form>
      {invitationUrl && <div className="invitation-result"><strong>{dictionary.team.invitationLink}</strong><code>{invitationUrl}</code></div>}
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="users-list">
        {users.map(user => <article key={user.id} className="user-row">
          <div><strong>{user.displayName}</strong><span>{user.email}</span></div>
          <span>{dictionary.roles[user.role]}</span>
          <span className={user.isActive ? "status-active" : "status-inactive"}>{user.isActive ? dictionary.team.active : dictionary.team.inactive}</span>
          <button type="button" onClick={() => changeStatus(user)}>{user.isActive ? dictionary.team.deactivate : dictionary.team.activate}</button>
        </article>)}
      </div>
    </section>
  );
}
