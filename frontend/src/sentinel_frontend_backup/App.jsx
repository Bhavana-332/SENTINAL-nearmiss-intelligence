
import React, { useEffect, useState } from 'react'
import {
  ShieldCheck,
  LayoutDashboard,
  FileWarning,
  BrainCircuit,
  Search,
  Plus,
  Activity,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  ArrowUpRight
} from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import { api } from './api'

const initialIncident = {
  incident_id: `INC-${String(Date.now()).slice(-5)}`,
  location: 'Warehouse B - Zone 3',
  equipment: 'Forklift F-07',
  shift: 'Evening',
  category: 'Pedestrian Near-Miss',
  condition: 'Obstructed visibility',
  description: '',
  severity: 'High'
}

export default function App() {
  const [page, setPage] = useState('Overview')
  const [health, setHealth] = useState(null)
  const [stats, setStats] = useState(null)
  const [incidents, setIncidents] = useState([])
  const [question, setQuestion] = useState(
    'Have we experienced similar forklift and pedestrian near-misses, and what happened after previous corrective actions?'
  )
  const [investigation, setInvestigation] = useState(null)
  const [loading, setLoading] = useState(false)
  const [notice, setNotice] = useState('')
  const [form, setForm] = useState(initialIncident)

  async function refresh() {
    try {
      const [h, s, i] = await Promise.all([
        api.health(),
        api.dashboard(),
        api.incidents()
      ])

      setHealth(h)
      setStats(s)
      setIncidents(i)
    } catch (e) {
      setNotice(e.message)
    }
  }

  useEffect(() => {
    refresh()
  }, [])

  async function submitIncident(e) {
    e.preventDefault()
    setLoading(true)
    setNotice('')

    try {
      const result = await api.createIncident(form)

      setNotice(`Incident saved. Hindsight status: ${result.memory_status}`)
      setForm({
        ...initialIncident,
        incident_id: `INC-${String(Date.now()).slice(-5)}`
      })

      await refresh()
    } catch (e) {
      setNotice(e.message)
    } finally {
      setLoading(false)
    }
  }

  async function runInvestigation(e) {
    e.preventDefault()
    setLoading(true)
    setNotice('SENTINEL is recalling historical memories…')

    try {
      const result = await api.investigate({ question })
      setInvestigation(result)
      setNotice('Investigation completed.')
    } catch (e) {
      setNotice(e.message)
    } finally {
      setLoading(false)
    }
  }

  async function setupMemory() {
    setLoading(true)
    setNotice('Connecting to Hindsight Cloud…')

    try {
      const r = await api.setupMemory()
      setNotice(`Memory bank created: ${r.bank_id}`)
      await refresh()
    } catch (e) {
      setNotice(e.message)
    } finally {
      setLoading(false)
    }
  }

  const nav = [
    { name: 'Overview', icon: LayoutDashboard },
    { name: 'Incidents', icon: FileWarning },
    { name: 'Investigation', icon: Search },
    { name: 'Memory Observatory', icon: BrainCircuit }
  ]

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <ShieldCheck size={21} />
          </div>
          <div>
            <b>SENTINEL</b>
            <small>NEAR-MISS INTELLIGENCE</small>
          </div>
        </div>

        <div className="workspace-label">WORKSPACE</div>

        {nav.map(n => (
          <button
            key={n.name}
            className={`nav-item ${page === n.name ? 'active' : ''}`}
            onClick={() => setPage(n.name)}
          >
            <n.icon size={17} />
            {n.name}
          </button>
        ))}

        <div className="sidebar-bottom">
          <div className="live-dot" />
          Prototype environment
          <span>v0.1</span>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <span className="eyebrow">
              WAREHOUSE SAFETY / INTELLIGENCE
            </span>
            <h1>{page}</h1>
          </div>

          <button
            className="icon-button"
            onClick={refresh}
            title="Refresh"
          >
            <RefreshCw size={17} />
          </button>
        </header>

        {notice && <div className="notice">{notice}</div>}

        {/* OVERVIEW */}

        {page === 'Overview' && (
          <section>
            <div className="hero">
              <div>
                <div className="eyebrow green">
                  PERSISTENT MEMORY ENABLED WORKFLOW
                </div>

                <h2>
                  Learn from every
                  <br />
                  <em>near-miss.</em>
                </h2>

                <p>
                  SENTINEL connects incident history, corrective actions
                  and follow-up evidence to help safety teams investigate
                  recurring patterns.
                </p>

                <button
                  className="primary"
                  onClick={() => setPage('Investigation')}
                >
                  Start an investigation
                  <ArrowUpRight size={16} />
                </button>
              </div>

              <div className="hero-art">
                <div className="orbit orbit-one" />
                <div className="orbit orbit-two" />

                <div className="core">
                  <ShieldCheck size={42} />
                </div>

                <div className="orbit-node node-a">INC</div>
                <div className="orbit-node node-b">MEM</div>
                <div className="orbit-node node-c">ACT</div>
              </div>
            </div>

            <div className="stat-grid">
              <Stat
                label="Recorded incidents"
                value={stats?.total_incidents ?? '—'}
                icon={<FileWarning />}
              />

              <Stat
                label="High-severity reports"
                value={stats?.high_severity ?? '—'}
                icon={<AlertTriangle />}
              />

              <Stat
                label="Open actions"
                value={stats?.open_actions ?? '—'}
                icon={<Activity />}
              />

              <Stat
                label="Completed actions"
                value={stats?.completed_actions ?? '—'}
                icon={<CheckCircle2 />}
              />
            </div>

            <div className="section-heading">
              <div>
                <h3>Recent incident reports</h3>
                <p>
                  Structured records from the local incident database
                </p>
              </div>

              <button
                className="text-button"
                onClick={() => setPage('Incidents')}
              >
                View all <ArrowUpRight size={14} />
              </button>
            </div>

            <IncidentTable incidents={stats?.recent_incidents || []} />
          </section>
        )}

        {/* INCIDENTS */}

        {page === 'Incidents' && (
          <section className="two-col">
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h3>Report a near-miss</h3>
                  <p>Submit a structured incident record.</p>
                </div>
                <Plus size={18} />
              </div>

              <form onSubmit={submitIncident} className="form">
                <Field label="Incident ID">
                  <input
                    value={form.incident_id}
                    onChange={e =>
                      setForm({ ...form, incident_id: e.target.value })
                    }
                    required
                  />
                </Field>

                <Field label="Location">
                  <input
                    value={form.location}
                    onChange={e =>
                      setForm({ ...form, location: e.target.value })
                    }
                    required
                  />
                </Field>

                <Field label="Equipment">
                  <input
                    value={form.equipment}
                    onChange={e =>
                      setForm({ ...form, equipment: e.target.value })
                    }
                    required
                  />
                </Field>

                <Field label="Shift">
                  <select
                    value={form.shift}
                    onChange={e =>
                      setForm({ ...form, shift: e.target.value })
                    }
                  >
                    <option>Morning</option>
                    <option>Evening</option>
                    <option>Night</option>
                  </select>
                </Field>

                <Field label="Category">
                  <input
                    value={form.category}
                    onChange={e =>
                      setForm({ ...form, category: e.target.value })
                    }
                    required
                  />
                </Field>

                <Field label="Condition">
                  <input
                    value={form.condition}
                    onChange={e =>
                      setForm({ ...form, condition: e.target.value })
                    }
                    required
                  />
                </Field>

                <Field label="Severity">
                  <select
                    value={form.severity}
                    onChange={e =>
                      setForm({ ...form, severity: e.target.value })
                    }
                  >
                    <option>Low</option>
                    <option>Medium</option>
                    <option>High</option>
                    <option>Critical</option>
                  </select>
                </Field>

                <Field label="What happened?">
                  <textarea
                    rows="4"
                    value={form.description}
                    onChange={e =>
                      setForm({ ...form, description: e.target.value })
                    }
                    required
                    placeholder="Describe the observed event and conditions…"
                  />
                </Field>

                <button className="primary full" disabled={loading}>
                  Save incident & retain memory
                </button>
              </form>
            </div>

            <div className="panel">
              <div className="panel-head">
                <div>
                  <h3>Incident history</h3>
                  <p>
                    {incidents.length} records in local database
                  </p>
                </div>
              </div>

              <IncidentTable incidents={incidents} />
            </div>
          </section>
        )}

        {/* INVESTIGATION */}

        {page === 'Investigation' && (
          <section className="investigation-layout">
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h3>Ask SENTINEL</h3>
                  <p>Investigate patterns using historical memory.</p>
                </div>
                <BrainCircuit size={19} />
              </div>

              <form onSubmit={runInvestigation} className="form">
                <Field label="Investigation question">
                  <textarea
                    rows="5"
                    value={question}
                    onChange={e => setQuestion(e.target.value)}
                  />
                </Field>

                <button className="primary full" disabled={loading}>
                  Recall & investigate <Search size={16} />
                </button>
              </form>

              <div className="hint">
                The agent retrieves relevant memories from Hindsight Cloud
                and reflects over them. Verify all evidence before acting.
              </div>
            </div>

            <div className="panel result-panel">
              <div className="panel-head">
                <div>
                  <h3>Investigation findings</h3>
                  <p>Evidence-backed response</p>
                </div>
                <span className="tag">ADVISORY</span>
              </div>

              {investigation ? (
                <>
                  <div className="answer">
                    <ReactMarkdown>
                      {investigation.answer || ''}
                    </ReactMarkdown>
                  </div>

                  <div className="evidence-title">
                    RECALLED MEMORY RESULTS (
                    {investigation.memory_results?.length || 0})
                  </div>

                  {(investigation.memory_results || []).map((m, i) => (
                    <div className="memory-item" key={m.id || i}>
                      <span>MEMORY {i + 1}</span>
                      <p>{m.text}</p>
                    </div>
                  ))}
                </>
              ) : (
                <div className="empty">
                  <BrainCircuit size={34} />
                  <b>No investigation yet</b>
                  <span>
                    Ask a question to retrieve relevant incident history.
                  </span>
                </div>
              )}
            </div>
          </section>
        )}

        {/* MEMORY OBSERVATORY */}

        {page === 'Memory Observatory' && (
          <section>
            <div className="hero compact">
              <div>
                <div className="eyebrow green">HINDSIGHT CLOUD</div>

                <h2>
                  Memory is the
                  <br />
                  <em>learning layer.</em>
                </h2>

                <p>
                  Explore historical knowledge retrieved by SENTINEL
                  and understand how memory supports incident investigations.
                </p>
              </div>

              <div className="memory-symbol">
                <BrainCircuit size={62} />
              </div>
            </div>

            <div className="stat-grid three">
              <Stat
                label="Memory provider"
                value="Hindsight"
                icon={<BrainCircuit />}
              />

              <Stat
                label="Bank ID"
                value="sentinel-warehouse-demo"
                icon={<ShieldCheck />}
              />

              <Stat
                label="Latest recalled memories"
                value={investigation?.memory_results?.length || 0}
                icon={<Activity />}
              />
            </div>

            <div className="panel">
              <div className="panel-head">
                <div>
                  <h3>Memory operations</h3>
                  <p>
                    Real SDK operations, not a simulated memory counter.
                  </p>
                </div>

                <span
                  className={`tag ${
                    health?.hindsight_configured ? 'good' : 'warn'
                  }`}
                >
                  {health?.hindsight_configured
                    ? 'KEY CONFIGURED'
                    : 'KEY MISSING'}
                </span>
              </div>

              <div className="operation-grid">
                <Operation
                  title="RETAIN"
                  desc="Store incident reports, actions and follow-up outcomes."
                />

                <Operation
                  title="RECALL"
                  desc="Retrieve related memories using a natural-language query."
                />

                <Operation
                  title="REFLECT"
                  desc="Synthesize a response grounded in remembered information."
                />
              </div>

              <button
                className="secondary"
                onClick={setupMemory}
                disabled={loading}
              >
                Create / initialize memory bank
              </button>
            </div>

            <div className="panel" style={{ marginTop: 16 }}>
              <div className="panel-head">
                <div>
                  <h3>Latest recalled memories</h3>
                  <p>
                    Historical information retrieved during the latest
                    investigation.
                  </p>
                </div>

                <span className="tag good">HINDSIGHT RECALL</span>
              </div>

              {investigation?.memory_results?.length > 0 ? (
                investigation.memory_results.map((m, i) => (
                  <div className="memory-item" key={m.id || i}>
                    <span>
                      MEMORY {i + 1} ·{' '}
                      {(m.type || 'HISTORICAL RECORD').toUpperCase()}
                    </span>

                    <p>{m.text}</p>

                    <small style={{ color: '#71869a' }}>
                      Retrieved from Hindsight · Requires evidence verification
                    </small>
                  </div>
                ))
              ) : (
                <div className="empty">
                  <BrainCircuit size={34} />

                  <b>No recalled memories yet</b>

                  <span>
                    Run an investigation to retrieve relevant historical
                    information from Hindsight.
                  </span>
                </div>
              )}
            </div>

            <div className="notice" style={{ marginTop: 16 }}>
              Hindsight memories provide historical context. Retrieved
              information must be checked against authoritative incident
              records before safety decisions are made.
            </div>
          </section>
        )}

        <footer>
          S E N T I N E L
          <span>
            Prototype only · Human review required for safety decisions
          </span>
        </footer>
      </main>
    </div>
  )
}

function Stat({ label, value, icon }) {
  return (
    <div className="stat">
      <div className="stat-top">
        <span>{label}</span>
        <i>{icon}</i>
      </div>
      <strong>{value}</strong>
    </div>
  )
}

function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  )
}

function Operation({ title, desc }) {
  return (
    <div className="operation">
      <b>{title}</b>
      <p>{desc}</p>
    </div>
  )
}

function IncidentTable({ incidents }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>INCIDENT</th>
            <th>LOCATION</th>
            <th>EQUIPMENT</th>
            <th>SEVERITY</th>
          </tr>
        </thead>

        <tbody>
          {incidents.length ? (
            incidents.map(i => (
              <tr key={i.incident_id}>
                <td>
                  <b>{i.incident_id}</b>
                  <small>{i.category}</small>
                </td>

                <td>{i.location}</td>
                <td>{i.equipment}</td>

                <td>
                  <span
                    className={`severity ${(i.severity || '').toLowerCase()}`}
                  >
                    {i.severity}
                  </span>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan="4" className="empty-cell">
                No incidents yet. Add your first report.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
