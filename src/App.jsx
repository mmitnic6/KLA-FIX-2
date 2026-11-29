import { useEffect, useMemo, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./App.css";

const defaultOfficers = [
  { id: "OFF-001", name: "Sarah Namusoke", role: "Sanitation Officer", division: "Central", status: "Available", avatar: "SN" },
  { id: "OFF-002", name: "David Okello", role: "Roads Officer", division: "Kawempe", status: "Available", avatar: "DO" },
  { id: "OFF-003", name: "Grace Nankya", role: "Drainage Officer", division: "Makindye", status: "Busy", avatar: "GN" },
  { id: "OFF-004", name: "Brian Ssemanda", role: "Infrastructure Officer", division: "Nakawa", status: "Available", avatar: "BS" },
  { id: "OFF-005", name: "Peter Mugisha", role: "Public Works Officer", division: "Rubaga", status: "Available", avatar: "PM" },
];

const defaultReports = [
  {
    id: "KLA-1047",
    issue: "Garbage",
    location: "Nsangi",
    division: "Rubaga",
    status: "Pending",
    priority: "High",
    description: "Garbage has not been collected and needs urgent attention.",
    createdAt: "Today",
    officerId: null,
  },
  {
    id: "KLA-1048",
    issue: "Pothole",
    location: "Kampala Road",
    division: "Central",
    status: "In Progress",
    priority: "High",
    description: "A large pothole is affecting traffic and road safety.",
    createdAt: "Today",
    officerId: "OFF-001",
  },
  {
    id: "KLA-1049",
    issue: "Streetlight",
    location: "Ntinda",
    division: "Nakawa",
    status: "Resolved",
    priority: "Low",
    description: "A faulty streetlight was reported and requires maintenance.",
    createdAt: "Yesterday",
    officerId: "OFF-004",
  },
  {
    id: "KLA-1050",
    issue: "Drainage",
    location: "Bwaise",
    division: "Kawempe",
    status: "Overdue",
    priority: "Urgent",
    description: "Blocked drainage is causing flooding in the area.",
    createdAt: "Yesterday",
    officerId: null,
  },
];

const menuItems = [
  ["📊", "Dashboard"],
  ["🎫", "All Tickets"],
  ["🗺️", "Live Map"],
  ["👮", "Officers"],
  ["📈", "Reports"],
  ["⚙️", "Settings"],
];

function App() {
  const [notifications, setNotifications] = useState([
    {
      id: 1,
      title: "System Ready",
      message: "Welcome to Kampala Fix.",
    },
  ]);
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem("kla-fix-theme") === "dark";
  });
  const [showNotifications, setShowNotifications] = useState(false);
  const [activePage, setActivePage] = useState("Dashboard");
  const [showReportModal, setShowReportModal] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState("");
  const [officers, setOfficers] = useState(defaultOfficers);
  const [reports, setReports] = useState(() => {
    const saved = localStorage.getItem("kla-fix-reports");
    return saved ? JSON.parse(saved) : defaultReports;
  });

  useEffect(() => {
    localStorage.setItem("kla-fix-reports", JSON.stringify(reports));
  }, [reports]);

  useEffect(() => {
    localStorage.setItem("kla-fix-theme", darkMode ? "dark" : "light");
  }, [darkMode]);
 

  const stats = useMemo(
    () => ({
      total: reports.length,
      pending: reports.filter((r) => r.status === "Pending").length,
      overdue: reports.filter((r) => r.status === "Overdue").length,
      resolved: reports.filter((r) => r.status === "Resolved").length,
    }),
    [reports]
  );

  function showMessage(message) {
    setToast(message);
    setTimeout(() => setToast(""), 3000);
  }

  function getOfficer(officerId) {
    return defaultOfficers.find((officer) => officer.id === officerId);
  }

  async function createReport(newReportData) {
  try {
    const response = await fetch(
      "http://localhost:5000/api/reports",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          issue: newReportData.issue,
          location: newReportData.location,
          division: newReportData.division,
        }),
      }
    );

    if (!response.ok) {
      throw new Error("Failed to create report");
    }

    const createdReport = await response.json();

    // Add the new report to the dashboard immediately
    setReports((currentReports) => [
      createdReport,
      ...currentReports,
    ]);

    setShowReportModal(false);
    showMessage(`${createdReport.id} created successfully`);

    return createdReport;
  } catch (error) {
    console.error("Error creating report:", error);
    alert("Could not save the report. Please check the backend.");
  }
}

  function updateStatus(id, status) {
    setReports((current) =>
      current.map((report) =>
        report.id === id ? { ...report, status } : report
      )
    );

    setSelectedReport((current) =>
      current && current.id === id ? { ...current, status } : current
    );

    showMessage(`${id} updated to ${status}`);
  }

  async function assignOfficer(reportId, officerId) {
    try {
      const response = await fetch(
        `http://localhost:5000/api/reports/${reportId}/assign`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            officerId,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to assign officer");
      }

      const data = await response.json();

      setReports((currentReports) =>
        currentReports.map((report) =>
          report.id === reportId ? data.report : report
        )
      );

      setSelectedReport((current) =>
        current && current.id === reportId ? data.report : current
      );

      // Refresh officers so their status updates too
      loadOfficers();

      showMessage(`Office<select
  onChange={(event) => {
    if (event.target.value) {
      assignOfficer(
        report.id,
        Number(event.target.value)
      );
    }
  }}
  defaultValue=""
>
  <option value="">Assign Officer</option>

  {officers.map((officer) => (
    <option key={officer.id} value={officer.id}>
      {officer.name} — {officer.role}
    </option>
  ))}
</select>r assigned successfully`);
      alert("Officer assigned successfully!");
    } catch (error) {
      console.error("Assignment error:", error);
      alert("Could not assign officer.");
    }
  }

  const filteredReports = reports.filter((report) =>
    `${report.id} ${report.issue} ${report.location} ${report.division} ${report.status}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className={darkMode ? "app dark" : "app"}>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-logo">K</div>

          <div>
            <h1>Kampala Fix</h1>
            <p>Fix Together</p>
          </div>
        </div>

        <nav className="sidebar-nav">
          {menuItems.map(([icon, label]) => (
            <button
              key={label}
              className={activePage === label ? "nav-item active" : "nav-item"}
              onClick={() => setActivePage(label)}
            >
              <span>{icon}</span>
              {label}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="online-status">
            <span className="online-dot"></span>
            System Online
          </div>

          <small>Kampala Fix v2.2</small>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="subtitle">Kampala Capital City Dashboard</p>
            <h2>{activePage}</h2>
          </div>

          <div className="header-actions">
            <div className="notification-wrapper">
              <button
                className="notification-button"
                onClick={() => setShowNotifications(!showNotifications)}
              >
                🔔
              </button>

              {showNotifications && (
                <div className="notification-panel">
                  <h3>🔔 Notifications</h3>

                  {notifications.map((notification) => (
                    <div className="notification-item" key={notification.id}>
                      <strong>{notification.title}</strong>
                      <p>{notification.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              className="theme-button"
              onClick={() => setDarkMode((current) => !current)}
              title="Switch between Light and Dark Mode"
            >
              {darkMode ? "☀️ Light Mode" : "🌙 Dark Mode"}
            </button>

            <button
              className="new-report-button"
              onClick={() => setShowReportModal(true)}
            >
              + New Report
            </button>
          </div>
        </header>

        <section className="page-content">
          {activePage === "Dashboard" && (
            <>
              <section className="stats-grid">
                <StatCard icon="🎫" title="Total Reports" value={stats.total} />
                <StatCard icon="⌛" title="Pending" value={stats.pending} />
                <StatCard icon="⚠️" title="Overdue" value={stats.overdue} />
                <StatCard icon="✅" title="Resolved" value={stats.resolved} />
              </section>

              <section className="dashboard-layout">
                <div className="panel">
                  <div className="panel-header">
                    <div>
                      <h3>Recent Reports</h3>
                      <p>Latest citizen reports across Kampala</p>
                    </div>

                    <button
                      className="view-all-button"
                      onClick={() => setActivePage("All Tickets")}
                    >
                      View All →
                    </button>
                  </div>

                  <ReportsTable
                    reports={reports.slice(0, 5)}
                    officers={defaultOfficers}
                    onSelect={setSelectedReport}
                  />
                </div>

                <div className="panel">
                  <h3>Officer Overview</h3>
                  <p>Current field response team</p>

                  <div className="officer-mini-list">
                    {defaultOfficers.slice(0, 4).map((officer) => {
                      const assigned = reports.filter(
                        (report) => report.officerId === officer.id
                      ).length;

                      return (
                        <div className="officer-mini" key={officer.id}>
                          <div className="officer-avatar">{officer.avatar}</div>

                          <div>
                            <strong>{officer.name}</strong>
                            <span>{assigned} assigned ticket(s)</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            </>
          )}

          {activePage === "All Tickets" && (
            <section className="panel tickets-page">
              <div className="panel-header">
                <div>
                  <h3>All Tickets</h3>
                  <p>Search and manage citizen reports</p>
                </div>
              </div>

              <input
                className="search-input"
                placeholder="Search by ticket, issue, location or status..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              <ReportsTable
                reports={filteredReports}
                officers={defaultOfficers}
                onSelect={setSelectedReport}
              />
            </section>
          )}

          {activePage === "Officers" && (
            <section className="officers-page">
              <div className="page-heading">
                <h3>Field Officers</h3>
                <p>Manage Kampala Fix response officers and assignments.</p>
              </div>

              <div className="officers-grid">
                {defaultOfficers.map((officer) => {
                  const assignedTickets = reports.filter(
                    (report) => report.officerId === officer.id
                  );

                  return (
                    <div className="officer-card" key={officer.id}>
                      <div className="officer-card-top">
                        <div className="officer-avatar large">{officer.avatar}</div>

                        <span
                          className={`officer-status ${officer.status.toLowerCase()}`}
                        >
                          {officer.status}
                        </span>
                      </div>

                      <h3>{officer.name}</h3>
                      <p>{officer.role}</p>

                      <div className="officer-details">
                        <span>📍 {officer.division}</span>
                        <span>🎫 {assignedTickets.length} assigned</span>
                      </div>

                      <button
                        onClick={() => {
                          setActivePage("All Tickets");
                          showMessage(`Open a ticket to assign ${officer.name}`);
                        }}
                      >
                        View Assignments
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {activePage === "Live Map" && (
            <LiveMap
              reports={reports}
              officers={defaultOfficers}
              onSelectTicket={setSelectedReport}
            />
          )}

          {activePage === "Reports" && <ReportsAnalytics reports={reports} />}

          {activePage === "Settings" && (
            <section className="panel placeholder-page">
              <div className="placeholder-icon">⚙️</div>
              <h3>Settings</h3>
              <p>System settings will be available in the next upgrade.</p>
            </section>
          )}
        </section>
      </main>

      {showReportModal && (
        <ReportModal
          onClose={() => setShowReportModal(false)}
          onSubmit={createReport}
        />
      )}

      {selectedReport && (
        <TicketModal
          report={selectedReport}
          officers={defaultOfficers}
          onClose={() => setSelectedReport(null)}
          onStatus={updateStatus}
          onAssign={assignOfficer}
        />
      )}

      {toast && <div className="toast">✓ {toast}</div>}
    </div>
  );
}

function ReportsAnalytics({ reports }) {
  const total = reports.length;

  const pending = reports.filter(
    (report) => report.status === "Pending"
  ).length;

  const inProgress = reports.filter(
    (report) => report.status === "In Progress"
  ).length;

  const resolved = reports.filter(
    (report) => report.status === "Resolved"
  ).length;

  const overdue = reports.filter(
    (report) => report.status === "Overdue"
  ).length;

  const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;

  const divisions = ["Central", "Kawempe", "Makindye", "Nakawa", "Rubaga"];

  const divisionStats = divisions.map((division) => ({
    division,
    count: reports.filter((report) => report.division === division).length,
  }));

  const maxDivisionReports = Math.max(...divisionStats.map((item) => item.count), 1);

  return (
    <section className="reports-analytics">
      <div className="page-heading">
        <h3>📊 Reports & Analytics</h3>
        <p>Monitor Kampala Fix performance and citizen reports.</p>
      </div>

      <div className="analytics-grid">
        <div className="analytics-card">
          <span>🎫 Total Reports</span>
          <strong>{total}</strong>
        </div>

        <div className="analytics-card">
          <span>⏳ Pending</span>
          <strong>{pending}</strong>
        </div>

        <div className="analytics-card">
          <span>🔄 In Progress</span>
          <strong>{inProgress}</strong>
        </div>

        <div className="analytics-card">
          <span>🚨 Overdue</span>
          <strong>{overdue}</strong>
        </div>

        <div className="analytics-card resolution-card">
          <span>✅ Resolution Rate</span>
          <strong>{resolutionRate}%</strong>
        </div>
      </div>

      <div className="analytics-layout">
        <div className="panel analytics-panel">
          <h3>Report Status</h3>
          <p>Current distribution of all reports.</p>

          <div className="status-chart">
            <StatusBar label="Pending" value={pending} total={total} type="pending" />
            <StatusBar label="In Progress" value={inProgress} total={total} type="progress" />
            <StatusBar label="Overdue" value={overdue} total={total} type="overdue" />
            <StatusBar label="Resolved" value={resolved} total={total} type="resolved" />
          </div>
        </div>

        <div className="panel analytics-panel">
          <h3>Reports by Division</h3>
          <p>Report distribution across Kampala divisions.</p>

          <div className="division-chart">
            {divisionStats.map((item) => (
              <div className="division-row" key={item.division}>
                <div className="division-label-row">
                  <span>{item.division}</span>
                  <strong>{item.count}</strong>
                </div>

                <div className="division-track">
                  <div
                    className="division-fill"
                    style={{ width: `${(item.count / maxDivisionReports) * 100}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="panel performance-panel">
        <h3>⚡ System Performance</h3>

        <div className="performance-grid">
          <div>
            <span>Total Tickets</span>
            <strong>{total}</strong>
          </div>

          <div>
            <span>Resolved</span>
            <strong>{resolved}</strong>
          </div>

          <div>
            <span>Active Work</span>
            <strong>{pending + inProgress}</strong>
          </div>

          <div>
            <span>Resolution Rate</span>
            <strong>{resolutionRate}%</strong>
          </div>
        </div>
      </div>
    </section>
  );
}

function StatusBar({ label, value, total, type }) {
  const percentage = total > 0 ? Math.round((value / total) * 100) : 0;

  return (
    <div className="status-bar-row">
      <div className="status-bar-label">
        <span>{label}</span>
        <strong>
          {value} ({percentage}%)
        </strong>
      </div>

      <div className="status-track">
        <div className={`status-fill ${type}`} style={{ width: `${percentage}%` }}></div>
      </div>
    </div>
  );
}

function StatCard({ icon, title, value }) {
  return (
    <div className="stat-card">
      <div className="stat-icon">{icon}</div>

      <div>
        <span>{title}</span>
        <strong>{value}</strong>
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  return (
    <span
      className={`status-badge ${status
        .toLowerCase()
        .replace(/\s/g, "-")}`}
    >
      {status}
    </span>
  );
}

function ReportsTable({ reports, officers, onSelect }) {
  return (
    <div className="table-container">
      <table>
        <thead>
          <tr>
            <th>Ticket</th>
            <th>Issue</th>
            <th>Location</th>
            <th>Officer</th>
            <th>Status</th>
          </tr>
        </thead>

        <tbody>
          {reports.map((report) => {
            const officer = officers.find(
              (item) => item.id === report.officerId
            );

            return (
              <tr
                key={report.id}
                onClick={() => onSelect(report)}
              >
                <td>
                  <strong>#{report.id}</strong>
                </td>

                <td>{report.issue}</td>
                <td>{report.location}</td>

                <td>
                  {officer ? officer.name : "Unassigned"}
                </td>

                <td>
                  <StatusBadge status={report.status} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function ReportModal({ onClose, onSubmit }) {
  const [form, setForm] = useState({
    issue: "Garbage",
    location: "",
    division: "Central",
    priority: "Medium",
    description: "",
  });

  function handleSubmit(e) {
    e.preventDefault();
    onSubmit(form);
  }

  return (
    <div className="modal-overlay">
      <form className="modal" onSubmit={handleSubmit}>
        <div className="modal-header">
          <div>
            <h3>Create New Report</h3>
            <p>Register a Kampala city issue.</p>
          </div>

          <button
            type="button"
            className="close-button"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <div className="form-grid">
          <label className="form-field">
            <span>Issue</span>

            <select
              value={form.issue}
              onChange={(e) =>
                setForm({ ...form, issue: e.target.value })
              }
            >
              <option>Garbage</option>
              <option>Pothole</option>
              <option>Streetlight</option>
              <option>Drainage</option>
              <option>Road Damage</option>
            </select>
          </label>

          <label className="form-field">
            <span>Division</span>

            <select
              value={form.division}
              onChange={(e) =>
                setForm({ ...form, division: e.target.value })
              }
            >
              <option>Central</option>
              <option>Kawempe</option>
              <option>Makindye</option>
              <option>Nakawa</option>
              <option>Rubaga</option>
            </select>
          </label>
        </div>

        <label className="form-field">
          <span>Location</span>

          <input
            required
            value={form.location}
            onChange={(e) =>
              setForm({ ...form, location: e.target.value })
            }
            placeholder="Enter location"
          />
        </label>

        <label className="form-field">
          <span>Priority</span>

          <select
            value={form.priority}
            onChange={(e) =>
              setForm({ ...form, priority: e.target.value })
            }
          >
            <option>Low</option>
            <option>Medium</option>
            <option>High</option>
            <option>Urgent</option>
          </select>
        </label>

        <label className="form-field">
          <span>Description</span>

          <textarea
            required
            rows="5"
            value={form.description}
            onChange={(e) =>
              setForm({ ...form, description: e.target.value })
            }
            placeholder="Describe the problem..."
          />
        </label>

        <div className="form-actions">
          <button
            type="button"
            className="cancel-button"
            onClick={onClose}
          >
            Cancel
          </button>

          <button className="submit-button">
            Create Ticket
          </button>
        </div>
      </form>
    </div>
  );
}

function TicketModal({
  report,
  officers,
  onClose,
  onStatus,
  onAssign,
}) {
  const [selectedOfficer, setSelectedOfficer] = useState(
    report.officerId || ""
  );

  const assignedOfficer = officers.find(
    (officer) => officer.id === report.officerId
  );

  return (
    <div className="modal-overlay">
      <div className="modal ticket-modal">
        <div className="modal-header">
          <div>
            <p className="ticket-number">#{report.id}</p>
            <h3>{report.issue}</h3>
          </div>

          <button className="close-button" onClick={onClose}>
            ×
          </button>
        </div>

        <div className="ticket-info">
          <div>
            <span>Location</span>
            <strong>{report.location}</strong>
          </div>

          <div>
            <span>Division</span>
            <strong>{report.division}</strong>
          </div>

          <div>
            <span>Priority</span>
            <strong>{report.priority}</strong>
          </div>

          <div>
            <span>Status</span>
            <StatusBadge status={report.status} />
          </div>
        </div>

        <div className="ticket-description">
          <span>Description</span>
          <p>{report.description}</p>
        </div>

        <div className="assignment-section">
          <h4>👮 Assign Field Officer</h4>

          <p>
            {assignedOfficer
              ? `Currently assigned to ${assignedOfficer.name}`
              : "No officer assigned yet"}
          </p>

          <div className="assignment-controls">
            <select
              value={selectedOfficer}
              onChange={(e) =>
                setSelectedOfficer(e.target.value)
              }
            >
              <option value="">Select officer...</option>

              {officers.map((officer) => (
                <option
                  key={officer.id}
                  value={officer.id}
                >
                  {officer.name} — {officer.division}
                </option>
              ))}
            </select>

            <button
              disabled={!selectedOfficer}
              onClick={() =>
                onAssign(report.id, selectedOfficer)
              }
            >
              Assign
            </button>
          </div>
        </div>

        <div className="status-actions">
          <button onClick={() => onStatus(report.id, "Pending")}>
            Pending
          </button>

          <button onClick={() => onStatus(report.id, "In Progress")}>
            In Progress
          </button>

          <button onClick={() => onStatus(report.id, "Resolved")}>
            Resolve
          </button>
        </div>
      </div>
    </div>
  );
}

function LiveMap({ reports, officers, onSelectTicket }) {
  const [selectedDivision, setSelectedDivision] = useState("All");

  // Kampala city centre
  const kampalaCenter = [0.3476, 32.5825];

  // Demo coordinates around Kampala.
  // Later, each report can store its real coordinates.
  const locations = [
    [0.3476, 32.5825],
    [0.3630, 32.5650],
    [0.3350, 32.5800],
    [0.3600, 32.6100],
    [0.3200, 32.5500],
    [0.3800, 32.6000],
    [0.3300, 32.6200],
  ];

  const visibleReports =
    selectedDivision === "All"
      ? reports
      : reports.filter(
          (report) => report.division === selectedDivision
        );

  return (
    <section className="live-map-page">
      <div className="map-header">
        <div>
          <h3>🗺️ Kampala Live Report Map</h3>
          <p>Live monitoring of citizen reports and response activity.</p>
        </div>

        <select
          className="map-filter"
          value={selectedDivision}
          onChange={(e) => setSelectedDivision(e.target.value)}
        >
          <option value="All">All Divisions</option>
          <option value="Central">Central</option>
          <option value="Kawempe">Kawempe</option>
          <option value="Makindye">Makindye</option>
          <option value="Nakawa">Nakawa</option>
          <option value="Rubaga">Rubaga</option>
        </select>
      </div>

      <div className="real-map-container">
        <MapContainer
          center={kampalaCenter}
          zoom={12}
          scrollWheelZoom={true}
          className="real-map"
        >
          <TileLayer
            attribution='&copy; OpenStreetMap contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {visibleReports.map((report, index) => {
            const officer = officers.find(
              (item) => item.id === report.officerId
            );

            const position = locations[index % locations.length];

            return (
              <Marker
                key={report.id}
                position={position}
              >
                <Popup>
                  <div className="map-popup">
                    <strong>{report.id}</strong>

                    <p>
                      <b>Issue:</b> {report.issue}
                    </p>

                    <p>
                      <b>Location:</b> {report.location}
                    </p>

                    <p>
                      <b>Status:</b> {report.status}
                    </p>

                    <p>
                      <b>Officer:</b>{" "}
                      {officer
                        ? officer.name
                        : "Unassigned"}
                    </p>

                    <button
                      onClick={() => onSelectTicket(report)}
                    >
                      Open Ticket
                    </button>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>

      <div className="map-summary">
        <div>
          <strong>{visibleReports.length}</strong>
          <span>Reports Displayed</span>
        </div>

        <div>
          <strong>
            {
              visibleReports.filter(
                (r) => r.status === "Pending"
              ).length
            }
          </strong>
          <span>Pending</span>
        </div>

        <div>
          <strong>
            {
              visibleReports.filter(
                (r) => r.status === "In Progress"
              ).length
            }
          </strong>
          <span>In Progress</span>
        </div>

        <div>
          <strong>
            {
              visibleReports.filter(
                (r) => r.status === "Resolved"
              ).length
            }
          </strong>
          <span>Resolved</span>
        </div>
      </div>
    </section>
  );
}

export default App;